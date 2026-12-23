import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';

/** What the route guards need to know about the session. Provided by the application that owns it. */
export interface SessionGate {
  validateSession(): Observable<boolean>;
  isAdmin(): boolean;
  homeRoute(): string;
}

export const SESSION_GATE = new InjectionToken<SessionGate>('koba.session-gate');
