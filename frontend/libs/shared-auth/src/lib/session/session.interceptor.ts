import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, Observable, of, switchMap } from 'rxjs';

import { authBus } from '../events/auth-bus';
import { sendAuthorized } from './authorized-request';
import { SessionStore } from './session.store';

const TOKEN_REFRESH_MARGIN_MS = 60_000;

/** Asks the shell for a new token. Returns `null` when nobody answers (remote running standalone). */
function requestToken(staleToken: string): Observable<string> | null {
  const answers: Observable<string>[] = [];
  authBus.emit('auth:token-request', { staleToken, reply: (token$) => answers.push(token$) });
  return answers[0] ?? null;
}

/** Attaches the JWT received through the event bus to the requests of a micro front-end. */
export const sessionInterceptor: HttpInterceptorFn = (request, next) => {
  const sessionStore = inject(SessionStore);
  const currentToken = sessionStore.accessToken();
  if (!currentToken) return next(request);

  const isExpiring = sessionStore.expiresAt() <= Date.now() + TOKEN_REFRESH_MARGIN_MS;
  const token$ =
    (isExpiring ? requestToken(currentToken)?.pipe(catchError(() => of(currentToken))) : null) ??
    of(currentToken);

  return token$.pipe(
    switchMap((accessToken) =>
      sendAuthorized(request, next, accessToken, {
        renewToken: requestToken,
        onUnauthorized: () => authBus.emit('auth:unauthorized'),
        onForbidden: () => authBus.emit('auth:forbidden'),
      }),
    ),
  );
};
