import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';

import { AuthSnapshot, authBus } from '../events/auth-bus';

/**
 * Local copy of the session inside a micro front-end, fed exclusively by the event bus.
 * Provided at the root route of each remote (never `providedIn: 'root'`): each remote owns its instance.
 */
@Injectable()
export class SessionStore {
  private readonly session = signal<AuthSnapshot | null>(null);

  readonly currentUser = computed(() => this.session()?.user ?? null);
  readonly accessToken = computed(() => this.session()?.accessToken ?? null);
  readonly expiresAt = computed(() => this.session()?.expiresAt ?? 0);

  constructor() {
    const update = (snapshot: AuthSnapshot) => this.session.set(snapshot);
    const clear = () => this.session.set(null);

    authBus.on('auth:login', update);
    authBus.on('auth:token-refreshed', update);
    authBus.on('auth:logout', clear);
    inject(DestroyRef).onDestroy(() => {
      authBus.off('auth:login', update);
      authBus.off('auth:token-refreshed', update);
      authBus.off('auth:logout', clear);
    });

    // Mitt does not replay past events: a remote loaded after the login asks for the current session.
    authBus.emit('auth:session-request');
  }
}
