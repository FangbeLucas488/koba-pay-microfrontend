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
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import {
  API_ENDPOINTS,
  Wallet,
  WalletPage,
  readResourceValue,
  reloadOnTransactionChange,
} from '@koba/shared-auth';
import { UserService } from '../../services/user.service';
import {
  Avatar,
  FcfaPipe,
  Icon,
  Loader,
  PageHeader,
  Pagination,
  StatusMessage,
} from '@koba/shared-ui';

const PAGE_SIZE = 8;

@Component({
  selector: 'app-admin-wallets',
  imports: [
    DatePipe,
    RouterLink,
    Avatar,
    Icon,
    PageHeader,
    Pagination,
    StatusMessage,
    FcfaPipe,
    Loader,
  ],
  templateUrl: './admin-wallets.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-7' },
})
export class AdminWallets {
  private readonly userService = inject(UserService);

  protected readonly pageIndex = signal(0);

  protected readonly walletsResource = httpResource<WalletPage>(() => ({
    url: API_ENDPOINTS.wallets.collection,
    params: { page: this.pageIndex(), size: PAGE_SIZE, sort: 'createdAt,desc' },
  }));
  protected readonly walletsPage = computed(() => readResourceValue(this.walletsResource));

  protected readonly subtitle = computed(() => {
    const page = this.walletsPage();
    return page ? `${page.totalElements.toLocaleString('fr-FR')} portefeuilles.` : '';
  });

  /** userId -> full name, refreshed whenever the page changes. */
  protected readonly ownerNames = signal<Record<number, string>>({});

  constructor() {
    reloadOnTransactionChange(this.walletsResource);
    effect(() => {
      const page = this.walletsPage();
      if (!page) return;
      const known = untracked(this.ownerNames);
      const missingIds = [...new Set(page.content.map((w) => w.userId))].filter(
        (id) => !(id in known),
      );
      if (missingIds.length) void this.loadOwners(missingIds);
    });
  }

  protected walletNumber(wallet: Wallet): string {
    return `WL-${String(wallet.id).padStart(4, '0')}`;
  }

  protected ownerName(wallet: Wallet): string {
    return this.ownerNames()[wallet.userId] ?? `Utilisateur #${wallet.userId}`;
  }

  private async loadOwners(ids: number[]): Promise<void> {
    const entries = await Promise.all(
      ids.map(async (id): Promise<[number, string] | null> => {
        try {
          const user = await firstValueFrom(this.userService.getById(id));
          return [id, `${user.firstName} ${user.lastName}`.trim()];
        } catch {
          return null; // Keep the "User #id" fallback.
        }
      }),
    );
    const found = Object.fromEntries(entries.filter((e): e is [number, string] => e !== null));
    this.ownerNames.update((current) => ({ ...current, ...found }));
  }
}
