import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { switchMap } from 'rxjs';

import { API_ENDPOINTS, sendAuthorized } from '@koba/shared-auth';
import { AuthService } from './auth.service';

// The token endpoint serves both login and refresh, so it must never wait for (or trigger) a refresh itself.
// Logout is public too: the refresh token is its credential, and it must work with an expired access token.
const PUBLIC_ENDPOINTS: readonly string[] = [
  API_ENDPOINTS.auth.login,
  API_ENDPOINTS.auth.register,
  API_ENDPOINTS.auth.logout,
];

/**
 * Attaches a valid bearer token to every private request.
 * - If the access token expires within the refresh margin, it is renewed first.
 * - If the API still answers 401, the token is renewed once and the request is replayed.
 * - If Keycloak rejects the refresh token or the retry is still unauthorized, the local session is cleared.
 * - On 403, the "access denied" page is shown and the user stays signed in.
 */
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const authService = inject(AuthService);
  const isPublicEndpoint = PUBLIC_ENDPOINTS.some((endpoint) => request.url.endsWith(endpoint));
  if (isPublicEndpoint) return next(request);

  return authService.getValidAccessToken().pipe(
    switchMap((accessToken) => {
      if (!accessToken) return next(request);
      return sendAuthorized(request, next, accessToken, {
        renewToken: (staleToken) => authService.refreshAccessToken(staleToken),
        onUnauthorized: () => authService.endSession(),
        // The profile check is handled by the route guards, which redirect to the login page.
        onForbidden: () => {
          if (!request.url.endsWith(API_ENDPOINTS.auth.me)) authService.showAccessDenied();
        },
      });
    }),
  );
};
