import {
  provideRemoteSession,
  TransactionTracker,
} from '@koba/shared-auth';

import { WalletService } from '../services/wallet.service';
import { UserService } from '../services/user.service';
import { TransferService } from '../services/transfer.service';
import { ClientWalletStore } from '../services/client-wallet.store';

/** Services are re-provided here so that they use this remote's HttpClient (and therefore its JWT). */
export const remoteProviders = [provideRemoteSession(), TransactionTracker, WalletService, UserService, TransferService, ClientWalletStore];
