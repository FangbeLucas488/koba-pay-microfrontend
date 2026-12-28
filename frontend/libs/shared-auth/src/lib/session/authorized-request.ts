import { HttpErrorResponse, HttpEvent, HttpHandlerFn, HttpRequest } from '@angular/common/http';
import { Observable, catchError, switchMap, tap, throwError } from 'rxjs';

/** How the caller reacts to authentication and authorization failures. */
export interface AuthFailureHandlers {
  /** Returns a new access token, or `null` when nobody can provide one. */
  renewToken: (staleToken: string) => Observable<string> | null;
  /** The API still answers 401 with a renewed token: the session is over. */
  onUnauthorized: () => void;
  /** The API answers 403: the user is known but not allowed. */
  onForbidden: () => void;
}

function hasStatus(error: unknown, status: number): boolean {
  return error instanceof HttpErrorResponse && error.status === status;
}

/**
 * Sends a request with the bearer token. A 401 renews the token and replays the request once; a 403 is
 * reported without any renewal. The error always reaches the caller too.
 */
export function sendAuthorized(
  request: HttpRequest<unknown>,
  next: HttpHandlerFn,
  accessToken: string,
  { renewToken, onUnauthorized, onForbidden }: AuthFailureHandlers,
): Observable<HttpEvent<unknown>> {
  const send = (token: string) =>
    next(request.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));

  return send(accessToken).pipe(
    catchError((error: unknown) => {
      const renewedToken$ = hasStatus(error, 401) ? renewToken(accessToken) : null;
      if (!renewedToken$) return throwError(() => error);

      return renewedToken$.pipe(
        // A failed renewal reports the original 401.
        catchError(() => throwError(() => error)),
        switchMap((token) =>
          send(token).pipe(
            tap({
              error: (retryError: unknown) => {
                if (hasStatus(retryError, 401)) onUnauthorized();
              },
            }),
          ),
        ),
      );
    }),
    tap({
      error: (error: unknown) => {
        if (hasStatus(error, 403)) onForbidden();
      },
    }),
  );
}
