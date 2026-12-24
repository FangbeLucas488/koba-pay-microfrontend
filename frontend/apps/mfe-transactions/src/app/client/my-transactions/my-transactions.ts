import { DatePipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';

import {
  API_ENDPOINTS,
  SessionStore,
  PageResponse,
  Transaction,
  readResourceValue,
  reloadOnTransactionChange,
} from '@koba/shared-auth';
import {
  Badge,
  CLIENT_TRANSACTION_LABELS,
  FcfaPipe,
  Loader,
  PageHeader,
  Pagination,
  SignedAmountPipe,
  StatusMessage,
  TRANSACTION_TYPE_TONES,
  TransactionReferencePipe,
  transferLabelOf,
} from '@koba/shared-ui';

const PAGE_SIZE = 10;
const PENDING_REFRESH_INTERVAL_MS = 60_000;

@Component({
  selector: 'app-my-transactions',
  imports: [
    DatePipe,
    Badge,
    PageHeader,
    Pagination,
    StatusMessage,
    FcfaPipe,
    SignedAmountPipe,
    TransactionReferencePipe,
    Loader,
  ],
  templateUrl: './my-transactions.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-7' },
})
export class MyTransactions {
  private readonly sessionStore = inject(SessionStore);

  protected readonly pageIndex = signal(0);

  protected readonly transactionsResource = httpResource<PageResponse<Transaction>>(() => {
    return this.sessionStore.currentUser()
      ? {
          url: API_ENDPOINTS.transactions.me,
          params: { page: this.pageIndex(), size: PAGE_SIZE },
        }
      : undefined;
  });
  protected readonly transactionsPage = computed(() =>
    readResourceValue(this.transactionsResource),
  );

  constructor() {
    reloadOnTransactionChange(this.transactionsResource);
    effect((onCleanup) => {
      const hasPendingTransactions = this.transactionsPage()?.content.some(
        (transaction) => transaction.status === 'PENDING',
      );
      if (!hasPendingTransactions) return;

      const intervalId = setInterval(() => {
        if (!this.transactionsResource.isLoading()) {
          this.transactionsResource.reload();
        }
      }, PENDING_REFRESH_INTERVAL_MS);
      onCleanup(() => clearInterval(intervalId));
    });
  }

  protected typeLabelOf(transaction: Transaction): string {
    return transaction.counterparty
      ? transferLabelOf(transaction)
      : this.typeLabels[transaction.type];
  }
  protected readonly typeLabels = CLIENT_TRANSACTION_LABELS;
  protected readonly typeTones = TRANSACTION_TYPE_TONES;
}
