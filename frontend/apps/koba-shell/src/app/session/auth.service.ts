import { HttpClient, HttpErrorResponse, HttpHeaders, HttpParams } from '@angular/common/http';
import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  catchError,
  defer,
  finalize,
  firstValueFrom,
  from,
  map,
  Observable,
  of,
  shareReplay,
  switchMap,
  tap,
  throwError,
} from 'rxjs';

import {
  API_ENDPOINTS,
  AppConfigService,
  AuthResponse,
  authBus,
  AuthEvents,
  AuthSnapshot,
  LoginPayload,
  RegisterPayload,
  User,
} from '@koba/shared-auth';

const SESSION_STORAGE_KEY = 'kobapay.session';
/** Public Keycloak client of the front-end (no secret): sent with every login, refresh and logout request. */
const KEYCLOAK_CLIENT_ID = 'kobapay-web';
/** The access token is renewed when it expires in less than this delay (leaves time for requests in flight). */
const TOKEN_REFRESH_MARGIN_MS = 60_000;
/** Interval between two background checks of the access token validity. */
const PROACTIVE_REFRESH_INTERVAL_MS = 30_000;
/**
 * Cross-tab lock (Web Locks API) held while a refresh token is exchanged. Keycloak rotates the refresh token
 * (single use): two tabs exchanging the same one would get the second refused and the session revoked.
 */
const REFRESH_LOCK_NAME = 'kobapay.token-refresh';

/** Token response of the Keycloak token endpoint (snake_case, as defined by OAuth 2.0). */
interface KeycloakTokenResponse {
  access_token: unknown;
  refresh_token: unknown;
  token_type: unknown;
  expires_in: unknown;
}

/** Session credentials, without the user profile (Keycloak does not return it). */
type SessionTokens = Omit<AuthResponse, 'user'>;

/** Reads the admin flag from a `role` string or a `roles` array ("ROLE_ADMIN", "admin" and "ADMIN" match). */
function hasAdminRole(user: (User & { roles?: unknown }) | null | undefined): boolean {
  const rawRoles: unknown[] = [user?.role, ...(Array.isArray(user?.roles) ? user.roles : [])];
  return rawRoles.some(
    (role) => typeof role === 'string' && role.trim().toUpperCase().replace('ROLE_', '') === 'ADMIN',
  );
}

/** Session saved in the browser: persistent ("remember me") first, then the one of this tab. */
function readStoredSession(
  rawSession: string | null = localStorage.getItem(SESSION_STORAGE_KEY) ??
    sessionStorage.getItem(SESSION_STORAGE_KEY),
): AuthResponse | null {
  if (!rawSession) return null;
  try {
    const session = JSON.parse(rawSession) as AuthResponse;
    // A session saved without expiry is treated as expired: its token is refreshed on first use.
    return { ...session, expiresAt: session.expiresAt ?? 0 };
  } catch {
    return null; // corrupted storage: behave as signed out
  }
}

/** `true` while the access token stays valid for longer than the refresh margin. */
function isFresh(session: AuthResponse): boolean {
  return (session.expiresAt ?? 0) > Date.now() + TOKEN_REFRESH_MARGIN_MS;
}

/**
 * Owner of the session, in the shell only. It talks to Keycloak, stores the tokens and publishes every change
 * to the micro front-ends through `authBus`. See `AUTHENTIFICATION_FRONTEND.md`.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly appConfig = inject(AppConfigService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly session = signal<AuthResponse | null>(readStoredSession());
  /** The refresh in progress, shared so that parallel API calls never refresh twice. */
  private refreshInFlight$: Observable<string> | null = null;
  /** The profile check in progress, shared by concurrent route guards. */
  private sessionValidation$: Observable<boolean> | null = null;
  /** Access token already confirmed by the backend: no second profile check for it. */
  private validatedAccessToken: string | null = null;
  private initialized = false;

  readonly currentUser = computed<User | null>(() => this.session()?.user ?? null);
  readonly accessToken = computed<string | null>(() => this.session()?.accessToken ?? null);
  readonly isAuthenticated = computed(() => this.session() !== null);
  readonly isAdmin = computed(() => hasAdminRole(this.session()?.user));

  constructor() {
    this.listenToRemotes();
  }

  /**
   * Called once at startup. Renews the token in the background (every 30 s and when the tab becomes visible
   * again, without blocking the first screen) and follows the logins / logouts done in other tabs.
   */
  initialize(): void {
    if (this.initialized) return;
    this.initialized = true;

    const keepTokenFresh = () => this.getValidAccessToken().subscribe({ error: () => undefined });
    const onVisibilityChange = () => {
      // Timers are throttled in background tabs: check again as soon as the user comes back.
      if (document.visibilityState === 'visible') keepTokenFresh();
    };
    const onStorageChange = (event: StorageEvent) => {
      // Only a session kept in localStorage is shared between tabs; a sessionStorage one belongs to this tab.
      if (event.storageArea !== localStorage || event.key !== SESSION_STORAGE_KEY) return;
      if (sessionStorage.getItem(SESSION_STORAGE_KEY)) return;

      if (event.newValue !== null) this.adoptStoredSession(readStoredSession(event.newValue));
      else if (this.session()) this.endSession(); // logged out in another tab
    };

    const interval = setInterval(keepTokenFresh, PROACTIVE_REFRESH_INTERVAL_MS);
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('storage', onStorageChange);
    this.destroyRef.onDestroy(() => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('storage', onStorageChange);
    });
    keepTokenFresh();
  }

  /**
   * Authenticates the user with Keycloak (password grant), then loads the profile.
   * @param shouldRemember keep the session after the browser is closed (localStorage) or not (sessionStorage).
   */
  login(payload: LoginPayload, shouldRemember: boolean): Observable<AuthResponse> {
    return this.requestTokens({
      grant_type: 'password',
      username: payload.identifier,
      password: payload.password,
    }).pipe(
      // Keycloak only returns tokens: the profile (role, wallet...) comes from the API.
      switchMap((tokens) =>
        this.fetchProfile(tokens.accessToken).pipe(map((user): AuthResponse => ({ ...tokens, user }))),
      ),
      tap((session) => {
        this.validatedAccessToken = session.accessToken;
        this.writeSession(session, shouldRemember ? localStorage : sessionStorage);
      }),
    );
  }

  /**
   * Creates a client account, then signs the new user in.
   * Emits `null` when the account was created but the automatic sign-in failed.
   */
  register(payload: RegisterPayload): Observable<AuthResponse | null> {
    return this.http.post<unknown>(API_ENDPOINTS.auth.register, payload).pipe(
      switchMap(() => this.login({ identifier: payload.email, password: payload.password }, false)
        .pipe(catchError(() => of(null)))),
    );
  }

  /**
   * Signs out locally first, then ends the Keycloak session (through the gateway).
   * The Keycloak call is best effort: the user is signed out even if it cannot be reached.
   */
  logout(): void {
    const refreshToken = this.session()?.refreshToken;
    this.endSession();
    if (!refreshToken) return;

    this.http
      .post(
        `${this.appConfig.gatewayUrl}${API_ENDPOINTS.auth.logout}`,
        this.keycloakForm({ refresh_token: refreshToken }),
      )
      .pipe(catchError(() => of(null)))
      .subscribe();
  }

  /** Clears the credentials and immediately leaves any protected screen. */
  endSession(): void {
    this.writeSession(null);
    void this.router.navigate(['/login']);
  }

  /** Shows the "access denied" page. The user stays signed in: a 403 is about rights, not identity. */
  showAccessDenied(): void {
    void this.router.navigate(['/forbidden']);
  }

  /**
   * Returns the current access token, renewed first when it is about to expire.
   * Emits `null` when nobody is signed in.
   */
  getValidAccessToken(): Observable<string | null> {
    const session = this.session();
    if (!session) return of(null);
    if (isFresh(session)) return of(session.accessToken);

    // On a transient refresh failure, let the API decide whether the current token still works.
    return this.refreshAccessToken(session.accessToken).pipe(
      catchError(() => of(session.accessToken)),
    );
  }

  /**
   * Exchanges the refresh token for new tokens (Keycloak rotates it). A rejected refresh token ends the session.
   *
   * @param staleAccessToken the access token the caller found expired or refused. If another tab already
   *   replaced it, the tokens of that tab are used and no second exchange is made.
   */
  refreshAccessToken(
    staleAccessToken: string | null = this.accessToken(),
  ): Observable<string> {
    if (this.refreshInFlight$) return this.refreshInFlight$;

    const exchange = async (): Promise<string> => {
      // Another tab may have renewed the tokens while this one waited for the lock.
      this.adoptStoredSession(readStoredSession());

      const session = this.session();
      if (!session) throw new Error('Cannot refresh without an active session.');
      if (session.accessToken !== staleAccessToken && isFresh(session)) return session.accessToken;

      try {
        const tokens = await firstValueFrom(
          this.requestTokens({ grant_type: 'refresh_token', refresh_token: session.refreshToken }),
        );
        // Same storage as before the refresh.
        const storage = localStorage.getItem(SESSION_STORAGE_KEY) ? localStorage : sessionStorage;
        this.writeSession({ ...tokens, user: session.user }, storage);
        return tokens.accessToken;
      } catch (error) {
        // 400 / 401: the refresh token is expired, revoked or already used.
        if (error instanceof HttpErrorResponse && (error.status === 400 || error.status === 401)) {
          this.endSession();
        }
        throw error;
      }
    };

    const locks: LockManager | undefined = globalThis.navigator?.locks;
    this.refreshInFlight$ = defer(() =>
      from(locks ? locks.request(REFRESH_LOCK_NAME, exchange) : exchange()),
    ).pipe(
      finalize(() => (this.refreshInFlight$ = null)),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    return this.refreshInFlight$;
  }

  /**
   * Used by the route guards: confirms that a restored session still belongs to a profile known by the backend.
   * A recreated Keycloak realm (401) or a deleted profile (404) makes the stored credentials useless.
   */
  validateSession(): Observable<boolean> {
    const session = this.session();
    if (!session) return of(false);
    if (this.validatedAccessToken === session.accessToken) return of(true);

    this.sessionValidation$ ??= this.getValidAccessToken().pipe(
      switchMap((accessToken) => {
        if (!accessToken) return of(false);
        return this.fetchProfile(accessToken).pipe(
          map((user) => {
            const current = this.session();
            if (!current || (current.user && current.user.id !== user.id)) return false;
            this.writeSession({ ...current, user });
            this.validatedAccessToken = current.accessToken;
            return true;
          }),
        );
      }),
      catchError((error: unknown) => {
        if (error instanceof HttpErrorResponse && [401, 403, 404].includes(error.status)) {
          // No navigation here: the guard that asked for the check redirects.
          this.writeSession(null);
          return of(false);
        }
        return throwError(() => error);
      }),
      finalize(() => (this.sessionValidation$ = null)),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    return this.sessionValidation$;
  }

  /** Default landing route of the signed-in user, depending on the role and the configured remotes. */
  homeRoute(): string {
    if (this.isAdmin()) return '/admin';
    const area = this.appConfig.remotes.find((remote) => remote.client)?.client;
    const path = area?.menuItems?.[0]?.path ?? area?.paths[0];
    // No client micro front-end configured: there is no screen to show.
    return path ? `/${path}` : '/forbidden';
  }

  /** Answers the events sent by the micro front-ends. */
  private listenToRemotes(): void {
    const onSessionRequest = () => {
      const session = this.session();
      if (session) authBus.emit('auth:login', this.toSnapshot(session));
    };
    const onTokenRequest = ({ staleToken, reply }: AuthEvents['auth:token-request']) =>
      reply(this.refreshAccessToken(staleToken));
    const onUnauthorized = () => this.endSession();
    const onForbidden = () => this.showAccessDenied();

    authBus.on('auth:session-request', onSessionRequest);
    authBus.on('auth:token-request', onTokenRequest);
    authBus.on('auth:unauthorized', onUnauthorized);
    authBus.on('auth:forbidden', onForbidden);
    this.destroyRef.onDestroy(() => {
      authBus.off('auth:session-request', onSessionRequest);
      authBus.off('auth:token-request', onTokenRequest);
      authBus.off('auth:unauthorized', onUnauthorized);
      authBus.off('auth:forbidden', onForbidden);
    });
  }

  /**
   * The only place where the session changes: memory, browser storage and event bus stay aligned.
   * @param next the new session, or `null` to sign out (both storages are then emptied).
   * @param storage where to save `next`; omitted when the change must not be persisted.
   */
  private writeSession(next: AuthResponse | null, storage?: Storage): void {
    const previous = this.session();
    this.session.set(next);

    if (!next) {
      this.validatedAccessToken = null;
      localStorage.removeItem(SESSION_STORAGE_KEY);
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
      if (previous) authBus.emit('auth:logout');
      return;
    }

    storage?.setItem(SESSION_STORAGE_KEY, JSON.stringify(next));
    if (!previous) {
      authBus.emit('auth:login', this.toSnapshot(next));
    } else if (previous.accessToken !== next.accessToken || previous.user !== next.user) {
      authBus.emit('auth:token-refreshed', this.toSnapshot(next));
    }
  }

  /** What the micro front-ends receive: never the refresh token. */
  private toSnapshot({ accessToken, expiresAt, user }: AuthResponse): AuthSnapshot {
    return { accessToken, expiresAt: expiresAt ?? 0, user };
  }

  /** Takes the tokens stored by another tab when they are newer than the ones in memory. */
  private adoptStoredSession(stored: AuthResponse | null): void {
    const current = this.session();
    if (!current || !stored || stored.accessToken === current.accessToken) return;
    if ((stored.expiresAt ?? 0) >= (current.expiresAt ?? 0)) this.writeSession(stored);
  }

  private fetchProfile(accessToken: string): Observable<User> {
    const headers = new HttpHeaders({ Authorization: `Bearer ${accessToken}` });
    return this.http.get<User>(API_ENDPOINTS.auth.me, { headers });
  }

  private keycloakForm(fields: Record<string, string>): HttpParams {
    return new HttpParams({ fromObject: { client_id: KEYCLOAK_CLIENT_ID, ...fields } });
  }

  /** Posts a grant to the Keycloak token endpoint (login and refresh), reached through the gateway. */
  private requestTokens(grant: Record<string, string>): Observable<SessionTokens> {
    const url = `${this.appConfig.gatewayUrl}${API_ENDPOINTS.auth.login}`;
    return this.http.post<KeycloakTokenResponse>(url, this.keycloakForm(grant)).pipe(
      map((response) => {
        const { access_token, refresh_token, token_type, expires_in } = response ?? {};
        if (
          typeof access_token !== 'string' ||
          typeof refresh_token !== 'string' ||
          typeof token_type !== 'string' ||
          typeof expires_in !== 'number' ||
          !(expires_in > 0)
        ) {
          throw new Error('Keycloak returned an invalid token response.');
        }
        return {
          accessToken: access_token,
          refreshToken: refresh_token,
          tokenType: token_type,
          expiresIn: expires_in,
          expiresAt: Date.now() + expires_in * 1000,
        };
      }),
    );
  }
}
