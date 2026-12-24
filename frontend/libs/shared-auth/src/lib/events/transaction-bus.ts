import mitt, { Emitter } from 'mitt';

import { Transaction } from '../models/transaction.model';

/** Changes of the money movements. Any screen showing a balance or a history listens to them. */
export type TransactionEvents = {
  /** An operation was accepted by the backend and is being processed. */
  'transaction:submitted': { transactionId: number };
  /** The processing is over: balances and histories are now final. */
  'transaction:settled': { transactionId: number; status: Transaction['status'] };
  /** A transaction was removed by an administrator. */
  'transaction:deleted': { transactionId: number };
};

type TransactionWindow = Window & { kobaTransactionBus?: Emitter<TransactionEvents> };

/** One bus per page, stored on `window` for the same reason as `authBus`. */
export const transactionBus: Emitter<TransactionEvents> = ((
  window as TransactionWindow
).kobaTransactionBus ??= mitt<TransactionEvents>());
