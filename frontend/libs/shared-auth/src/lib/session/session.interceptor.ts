import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, Observable, of, switchMap, throwError } from 'rxjs';

import { authBus } from '../events/auth-bus';
import { SessionStore } from './session.store';

const TOKEN_REFRESH_MARGIN_MS = 60_000;

function withBearerToken(request: HttpRequest<unknown>, accessToken: string): HttpRequest<unknown> {
  return request.clone({ setHeaders: { Authorization: `Bearer ${accessToken}` } });
}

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
      next(withBearerToken(request, accessToken)).pipe(
        catchError((error: unknown) => {
          if (!(error instanceof HttpErrorResponse) || error.status !== 401) {
            return throwError(() => error);
          }
          const renewed$ = requestToken(accessToken);
          if (!renewed$) return throwError(() => error);

          return renewed$.pipe(
            catchError(() => throwError(() => error)),
            switchMap((renewedToken) =>
              next(withBearerToken(request, renewedToken)).pipe(
                catchError((retryError: unknown) => {
                  if (retryError instanceof HttpErrorResponse && retryError.status === 401) {
                    authBus.emit('auth:unauthorized');
                  }
                  return throwError(() => retryError);
                }),
              ),
            ),
          );
        }),
      ),
    ),
  );
};
