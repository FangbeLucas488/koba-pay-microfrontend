import { toObservable, toSignal } from '@angular/core/rxjs-interop';

/**
 * Anchors `@angular/core/rxjs-interop` in the shared scope of every application that bundles this library.
 *
 * Module Federation only provides to the other apps the packages an application actually imports. The shell
 * does not use rxjs-interop itself, but the remotes do: without this import each remote would ship its own
 * copy, with a second Angular injection context (`toObservable()` would throw NG0203).
 * See `module-federation.shared.ts`.
 */
export const SHARED_RXJS_INTEROP = { toObservable, toSignal } as const;
