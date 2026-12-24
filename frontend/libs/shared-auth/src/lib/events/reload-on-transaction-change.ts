import { DestroyRef, effect, inject, Signal, signal, untracked } from '@angular/core';

import { transactionBus } from './transaction-bus';

/** The part of a `resource` / `httpResource` needed to refresh it. */
export interface ReloadableResource {
  readonly isLoading: Signal<boolean>;
  reload(): boolean;
}

/**
 * Reloads the resources each time a transaction changes. Must be called in an injection context.
 *
 * `reload()` is ignored while a resource is loading, so a change received at that moment is kept and applied
 * as soon as the current request ends: the screen never stays on stale data.
 */
export function reloadOnTransactionChange(...resources: ReloadableResource[]): void {
  const version = signal(0);
  const onChange = () => version.update((current) => current + 1);

  transactionBus.on('transaction:submitted', onChange);
  transactionBus.on('transaction:settled', onChange);
  transactionBus.on('transaction:deleted', onChange);
  inject(DestroyRef).onDestroy(() => {
    transactionBus.off('transaction:submitted', onChange);
    transactionBus.off('transaction:settled', onChange);
    transactionBus.off('transaction:deleted', onChange);
  });

  for (const resource of resources) {
    let appliedVersion = 0;
    effect(() => {
      const requestedVersion = version();
      if (requestedVersion === appliedVersion || resource.isLoading()) return;
      appliedVersion = requestedVersion;
      untracked(() => resource.reload());
    });
  }
}
