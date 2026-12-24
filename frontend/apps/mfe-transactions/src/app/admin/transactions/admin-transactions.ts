import { httpResource } from '@angular/common/http';
import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { debounceTime, distinctUntilChanged, firstValueFrom } from 'rxjs';

import {
  API_ENDPOINTS,
  PageResponse,
  Transaction,
  TransactionType,
  extractErrorMessage,
  readResourceValue,
  reloadOnTransactionChange,
  transactionBus,
} from '@koba/shared-auth';
import { TransactionService } from '../../services/transaction.service';
import {
  Badge,
  ConfirmDialog,
  FcfaPipe,
  Icon,
  Loader,
  PageHeader,
  Pagination,
  SearchField,
  SegmentedControl,
  SegmentedOption,
  SignedAmountPipe,
  StatusMessage,
  TRANSACTION_TYPE_LABELS,
  TRANSACTION_TYPE_TONES,
  TransactionReferencePipe,
} from '@koba/shared-ui';
import { ReverseTransferDialog } from '../../components/reverse-transfer-dialog/reverse-transfer-dialog';

type TypeFilter = 'ALL' | TransactionType;

const PAGE_SIZE = 8;
const SEARCH_DEBOUNCE_MS = 300;
const PENDING_REFRESH_INTERVAL_MS = 60_000;

const TYPE_FILTER_OPTIONS: readonly SegmentedOption<TypeFilter>[] = [
  { value: 'ALL', label: 'Toutes' },
  { value: 'DEPOSIT', label: 'Dépôts' },
  { value: 'WITHDRAWAL', label: 'Retraits' },
];

@Component({
  selector: 'app-admin-transactions',
  imports: [
    DatePipe,
    RouterLink,
    Badge,
    ConfirmDialog,
    Icon,
    PageHeader,
    Pagination,
    SearchField,
    SegmentedControl,
    StatusMessage,
    FcfaPipe,
    SignedAmountPipe,
    TransactionReferencePipe,
    Loader,
    ReverseTransferDialog,
  ],
  templateUrl: './admin-transactions.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-7' },
})
export class AdminTransactions {
  private readonly transactionService = inject(TransactionService);
  protected readonly transactionToReverse = signal<Transaction | null>(null);

  protected readonly searchText = signal('');
  protected readonly typeFilter = signal<TypeFilter>('ALL');
  protected readonly pageIndex = signal(0);

  private readonly debouncedSearchText = toSignal(
    toObservable(this.searchText).pipe(debounceTime(SEARCH_DEBOUNCE_MS), distinctUntilChanged()),
    { initialValue: '' },
  );

  /**
   * Only the sender-side leg of a transfer can be reversed, once, and never a reversal itself.
   * The "last transaction of the sender" rule is enforced by the backend (409 otherwise).
   */
  protected canReverse(transaction: Transaction): boolean {
    return (
      transaction.type === 'WITHDRAWAL' &&
      !!transaction.transferReference &&
      !transaction.reversedAt &&
      !transaction.reversalOfTransferReference
    );
  }

  protected readonly transactionsResource = httpResource<PageResponse<Transaction>>(() => {
    const params: Record<string, string | number> = {
      page: this.pageIndex(),
      size: PAGE_SIZE,
      sort: 'createdAt,desc',
    };
    const searchTerm = this.debouncedSearchText().trim();
    if (searchTerm) params['search'] = searchTerm;
    if (this.typeFilter() !== 'ALL') params['type'] = this.typeFilter();
    return { url: API_ENDPOINTS.transactions.collection, params };
  });
  protected readonly transactionsPage = computed(() =>
    readResourceValue(this.transactionsResource),
  );

  /** Totals of the transactions currently displayed (current page and filters). */
  protected readonly displayedDepositTotal = computed(() => this.sumDisplayed('DEPOSIT'));
  protected readonly displayedWithdrawalTotal = computed(() => this.sumDisplayed('WITHDRAWAL'));

  protected readonly transactionPendingDeletion = signal<Transaction | null>(null);
  protected readonly deletionTitle = computed(() => {
    const transaction = this.transactionPendingDeletion();
    return transaction ? `Supprimer la transaction ${transaction.reference} ?` : '';
  });
  protected readonly isDeleting = signal(false);
  protected readonly deletionError = signal<string | null>(null);

  protected readonly typeFilterOptions = TYPE_FILTER_OPTIONS;
  protected readonly typeLabels = TRANSACTION_TYPE_LABELS;
  protected readonly typeTones = TRANSACTION_TYPE_TONES;

  constructor() {
    reloadOnTransactionChange(this.transactionsResource);
    // A new search always restarts from the first page.
    effect(() => {
      this.debouncedSearchText();
      untracked(() => this.pageIndex.set(0));
    });

    // Reloads transactions every 60s while any are PENDING
    // so PENDING → SUCCESS is visible without manual refresh.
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

  protected changeTypeFilter(newFilter: TypeFilter): void {
    this.typeFilter.set(newFilter);
    this.pageIndex.set(0);
  }

  protected askDeletion(transaction: Transaction): void {
    this.deletionError.set(null);
    this.transactionPendingDeletion.set(transaction);
  }

  protected async confirmDeletion(): Promise<void> {
    const transaction = this.transactionPendingDeletion();
    if (!transaction) return;
    this.isDeleting.set(true);
    try {
      await firstValueFrom(this.transactionService.delete(transaction.id));
      transactionBus.emit('transaction:deleted', { transactionId: transaction.id });
    } catch (error) {
      this.deletionError.set(
        extractErrorMessage(error, 'La suppression de la transaction a échoué.'),
      );
    } finally {
      this.isDeleting.set(false);
      this.transactionPendingDeletion.set(null);
    }
  }

  private sumDisplayed(type: TransactionType): number {
    return (this.transactionsPage()?.content ?? [])
      .filter((transaction) => transaction.type === type)
      .reduce((total, transaction) => total + transaction.amount, 0);
  }
}
