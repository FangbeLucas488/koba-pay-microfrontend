import { httpResource } from '@angular/common/http';
import { computed, inject, Injectable } from '@angular/core';

import {
  API_ENDPOINTS,
  SessionStore,
  Wallet,
  readResourceValue,
  reloadOnTransactionChange,
} from '@koba/shared-auth';

/** Wallet of the signed-in client, shared by the wallet page and the deposit/withdrawal page. */
@Injectable({ providedIn: 'root' })
export class ClientWalletStore {
  private readonly sessionStore = inject(SessionStore);

  readonly walletResource = httpResource<Wallet>(() => {
    const user = this.sessionStore.currentUser();
    return user ? { url: API_ENDPOINTS.wallets.byOwner(user.id) } : undefined;
  });

  readonly wallet = computed(() => readResourceValue(this.walletResource));

  constructor() {
    reloadOnTransactionChange(this.walletResource);
  }

  reload(): void {
    this.walletResource.reload();
  }
}
