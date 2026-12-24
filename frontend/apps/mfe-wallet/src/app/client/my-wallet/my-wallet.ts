import { httpResource } from '@angular/common/http';
import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import {
  API_ENDPOINTS,
  SessionStore,
  PageResponse,
  Transaction,
  readResourceValue,
  reloadOnTransactionChange,
} from '@koba/shared-auth';
import { ClientWalletStore } from '../../services/client-wallet.store';
import {
  Avatar,
  Badge,
  CLIENT_TRANSACTION_LABELS,
  FcfaPipe,
  Icon,
  Loader,
  PageHeader,
  SignedAmountPipe,
  StatusMessage,
  TRANSACTION_STATUS_LABELS,
  TRANSACTION_STATUS_TONES,
  TransactionReferencePipe,
  WalletNumberPipe,
} from '@koba/shared-ui';

/** Number of operations listed in "Recent transactions". */
const RECENT_TRANSACTIONS_COUNT = 6;
/** Operations fetched at once; the monthly totals are computed from them. */
const TRANSACTIONS_FETCH_SIZE = 100;
/** Automatic reload interval for PENDING transactions (60s). */
const PENDING_REFRESH_INTERVAL_MS = 60_000;

@Component({
  selector: 'app-my-wallet',
  imports: [
    DatePipe,
    RouterLink,
    Avatar,
    Badge,
    Icon,
    PageHeader,
    StatusMessage,
    FcfaPipe,
    SignedAmountPipe,
    TransactionReferencePipe,
    WalletNumberPipe,
    Loader,
  ],
  templateUrl: './my-wallet.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-8' },
})
export class MyWallet {
  private readonly sessionStore = inject(SessionStore);
  protected readonly walletStore = inject(ClientWalletStore);

  protected readonly currentUser = this.sessionStore.currentUser;
  protected readonly firstName = computed(() => this.currentUser()?.firstName.split(' ')[0] ?? '');
  protected readonly fullName = computed(() => {
    const user = this.currentUser();
    return user ? `${user.firstName} ${user.lastName}` : '';
  });

  protected readonly transactionsResource = httpResource<PageResponse<Transaction>>(() => {
    return this.currentUser()
      ? {
          url: API_ENDPOINTS.transactions.me,
          params: {
            page: 0,
            size: TRANSACTIONS_FETCH_SIZE,
            sort: 'createdAt,desc',
          },
        }
      : undefined;
  });

  private readonly transactions = computed(
    () => readResourceValue(this.transactionsResource)?.content ?? [],
  );

  protected readonly recentTransactions = computed(() =>
    this.transactions().slice(0, RECENT_TRANSACTIONS_COUNT),
  );

  /** Successful deposits of the current calendar month. */
  protected readonly monthlyDepositTotal = computed(() => this.sumCurrentMonth('DEPOSIT'));
  /** Successful withdrawals of the current calendar month. */
  protected readonly monthlyWithdrawalTotal = computed(() => this.sumCurrentMonth('WITHDRAWAL'));

  protected readonly statusLabels = TRANSACTION_STATUS_LABELS;
  protected readonly statusTones = TRANSACTION_STATUS_TONES;
  protected readonly typeLabels = CLIENT_TRANSACTION_LABELS;

  constructor() {
    reloadOnTransactionChange(this.transactionsResource);
    // Reloads transactions every 60s while any are PENDING
    // so PENDING → SUCCESS is visible without manual refresh.
    effect((onCleanup) => {
      const hasPendingTransactions = this.transactions().some(
        (transaction) => transaction.status === 'PENDING',
      );
      if (!hasPendingTransactions) return;

      const intervalId = setInterval(() => {
        this.transactionsResource.reload();
      }, PENDING_REFRESH_INTERVAL_MS);
      onCleanup(() => clearInterval(intervalId));
    });
  }

  protected reload(): void {
    this.walletStore.reload();
    this.transactionsResource.reload();
  }

  private sumCurrentMonth(type: Transaction['type']): number {
    const now = new Date();
    return this.transactions()
      .filter((transaction) => {
        const date = new Date(transaction.createdAt);
        return (
          transaction.type === type &&
          transaction.status === 'SUCCESS' &&
          date.getFullYear() === now.getFullYear() &&
          date.getMonth() === now.getMonth()
        );
      })
      .reduce((total, transaction) => total + transaction.amount, 0);
  }
}
