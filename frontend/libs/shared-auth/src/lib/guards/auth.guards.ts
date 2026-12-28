import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';

import { SESSION_GATE } from './session-gate';

/** Only signed-in users can enter. Others are sent to the login page. */
export const authGuard: CanActivateFn = () => {
  const session = inject(SESSION_GATE);
  const router = inject(Router);
  return session
    .validateSession()
    .pipe(map((isValid) => (isValid ? true : router.createUrlTree(['/login']))));
};

/** Only administrators can enter. Signed-in clients are sent back to their home. */
export const adminGuard: CanActivateFn = () => {
  const session = inject(SESSION_GATE);
  const router = inject(Router);
  return session.validateSession().pipe(
    map((isValid) => {
      if (!isValid) return router.createUrlTree(['/login']);
      return session.isAdmin() ? true : router.createUrlTree([session.homeRoute()]);
    }),
  );
};

/** Login/register are for visitors only. Signed-in users go to their home route. */
export const guestGuard: CanActivateFn = () => {
  const session = inject(SESSION_GATE);
  const router = inject(Router);
  return session
    .validateSession()
    .pipe(map((isValid) => (isValid ? router.createUrlTree([session.homeRoute()]) : true)));
};

/** Root path: redirects to the right place depending on the session. */
export const homeRedirectGuard: CanActivateFn = () => {
  const session = inject(SESSION_GATE);
  const router = inject(Router);
  return session
    .validateSession()
    .pipe(map((isValid) => router.createUrlTree([isValid ? session.homeRoute() : '/login'])));
};
