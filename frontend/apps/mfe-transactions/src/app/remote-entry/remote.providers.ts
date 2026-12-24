import {
  provideRemoteSession,
  TransactionTracker,
} from '@koba/shared-auth';

import { TransactionService } from '../services/transaction.service';
import { TransferReversalService } from '../services/transfer-reversal.service';

/** Services are re-provided here so that they use this remote's HttpClient (and therefore its JWT). */
export const remoteProviders = [provideRemoteSession(), TransactionTracker, TransactionService, TransferReversalService];
