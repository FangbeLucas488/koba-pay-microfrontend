import { HttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { AppConfigService } from '../config/app-config.service';
import { authBus } from '../events/auth-bus';
import { provideRemoteSession } from './provide-remote-session';
import { SessionStore } from './session.store';

const snapshot = { accessToken: 'jwt-1', expiresAt: Date.now() + 3_600_000, user: null };

describe('micro front-end session over the event bus', () => {
  beforeEach(() => {
    authBus.all.clear();
    TestBed.configureTestingModule({
      providers: [
        ...provideRemoteSession(),
        provideHttpClientTesting(),
        { provide: AppConfigService, useValue: { apiUrl: 'http://api' } },
      ],
    });
  });

  const get = () => {
    TestBed.inject(HttpClient).get('/things').subscribe({ error: () => undefined });
    return TestBed.inject(HttpTestingController);
  };

  it('receives the session on login and drops it on logout', () => {
    const store = TestBed.inject(SessionStore);
    authBus.emit('auth:login', snapshot);
    expect(store.accessToken()).toBe('jwt-1');
    authBus.emit('auth:logout');
    expect(store.accessToken()).toBeNull();
  });

  it('gets the current session when loaded after the login', () => {
    authBus.on('auth:session-request', () => authBus.emit('auth:login', snapshot));
    expect(TestBed.inject(SessionStore).accessToken()).toBe('jwt-1');
  });

  it('attaches the JWT, then no header once logged out', () => {
    TestBed.inject(SessionStore);
    authBus.emit('auth:login', snapshot);
    expect(get().expectOne('http://api/things').request.headers.get('Authorization')).toBe(
      'Bearer jwt-1',
    );
    authBus.emit('auth:logout');
    expect(get().expectOne('http://api/things').request.headers.has('Authorization')).toBe(false);
  });

  it('asks the shell for a new token after a 401 and replays the request', () => {
    authBus.on('auth:token-request', ({ reply }) => reply(of('jwt-2')));
    TestBed.inject(SessionStore);
    authBus.emit('auth:login', snapshot);
    const http = get();
    http.expectOne('http://api/things').flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(http.expectOne('http://api/things').request.headers.get('Authorization')).toBe(
      'Bearer jwt-2',
    );
  });

  it('reports a 403 to the shell without requesting a token renewal', () => {
    const tokenRequest = vi.fn();
    const forbidden = vi.fn();
    authBus.on('auth:forbidden', forbidden);
    authBus.on('auth:token-request', tokenRequest);
    TestBed.inject(SessionStore);
    authBus.emit('auth:login', snapshot);
    const http = get();

    http.expectOne('http://api/things').flush(null, { status: 403, statusText: 'Forbidden' });

    expect(tokenRequest).not.toHaveBeenCalled();
    expect(forbidden).toHaveBeenCalledOnce();
  });
});
