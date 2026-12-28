import mitt, { Emitter } from 'mitt';
import { Observable } from 'rxjs';

import { User } from '../models/user.model';

/** What the shell publishes about the session. The refresh token never leaves the shell. */
export interface AuthSnapshot {
  accessToken: string;
  /** Expiry of the access token, in epoch milliseconds. */
  expiresAt: number;
  user: User | null;
}

export type AuthEvents = {
  /** Shell -> micro front-ends: a user signed in (also sent as the answer to `auth:session-request`). */
  'auth:login': AuthSnapshot;
  /** Shell -> micro front-ends: the access token (or the profile) was renewed. */
  'auth:token-refreshed': AuthSnapshot;
  /** Shell -> micro front-ends: the session is over. */
  'auth:logout': undefined;
  /** Micro front-end -> shell: sent when it is loaded after the login, to receive the current session. */
  'auth:session-request': undefined;
  /** Micro front-end -> shell: the token is expired or was refused, a fresh one is needed. */
  'auth:token-request': { staleToken: string; reply: (accessToken$: Observable<string>) => void };
  /** Micro front-end -> shell: the API refused even the renewed token. */
  'auth:unauthorized': undefined;
  /** Micro front-end -> shell: the API answered 403, the user is not allowed. */
  'auth:forbidden': undefined;
};

type AuthWindow = Window & { kobaAuthBus?: Emitter<AuthEvents> };

/**
 * One bus per page, stored on `window`: the micro front-ends talk to each other even if each of them bundles
 * its own copy of this library and of Mitt.
 */
export const authBus: Emitter<AuthEvents> = ((window as AuthWindow).kobaAuthBus ??= mitt<AuthEvents>());
