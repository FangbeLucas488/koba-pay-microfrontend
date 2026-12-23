import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { EnvironmentProviders, Provider } from '@angular/core';

import { baseUrlInterceptor } from '../auth/base-url.interceptor';
import { sessionInterceptor } from './session.interceptor';
import { SessionStore } from './session.store';

/** Route-level providers of a micro front-end: its own session and its own HttpClient. */
export function provideRemoteSession(): (Provider | EnvironmentProviders)[] {
  return [SessionStore, provideHttpClient(withInterceptors([baseUrlInterceptor, sessionInterceptor]))];
}
