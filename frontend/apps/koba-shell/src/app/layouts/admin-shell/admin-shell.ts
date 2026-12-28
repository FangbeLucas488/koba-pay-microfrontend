import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { AuthService } from '../../session/auth.service';
import { AppConfigService, RemoteNavigationItem } from '@koba/shared-auth';
import { BrandMark, Icon, ResponsiveSidebar, IconName } from '@koba/shared-ui';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

interface AdminNavigationItem {
  label: string;
  icon: IconName;
  route: string;
  /** The dashboard link must only be active on its exact URL. */
  isExactMatch: boolean;
}

function adminIcon(item: RemoteNavigationItem): IconName {
  if (item.path === 'users') return 'users';
  if (item.path === 'wallets') return 'wallet-admin';
  if (item.path === 'transactions') return 'swap';
  return 'grid';
}

/** Layout of the back-office: dark green sidebar + routed page. */
@Component({
  selector: 'app-admin-shell',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, BrandMark, Icon, ResponsiveSidebar],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex min-h-screen flex-col bg-ground lg:flex-row' },
  template: `
    <app-responsive-sidebar label="Navigation administration">
      <app-brand-mark brand variant="admin" />
      <app-brand-mark brand-desktop variant="admin" />
      @for (item of navigationItems(); track item.route) {
        <a
          class="nav-item nav-item-admin"
          ariaCurrentWhenActive="page"
          routerLinkActive
          [routerLink]="item.route"
          [routerLinkActiveOptions]="{ exact: item.isExactMatch }"
        >
          <app-icon [name]="item.icon" />
          {{ item.label }}
        </a>
      }
      <button
        footer
        type="button"
        class="nav-item nav-item-admin w-full cursor-pointer"
        (click)="authService.logout()"
      >
        <app-icon name="logout" />
        Déconnexion
      </button>
    </app-responsive-sidebar>

    <main class="flex min-w-0 flex-1 flex-col p-4 sm:p-6 lg:p-10">
      <router-outlet />
    </main>
  `,
})
export class AdminShell {
  protected readonly authService = inject(AuthService);
  private readonly config = inject(AppConfigService);
  protected readonly navigationItems = computed<AdminNavigationItem[]>(() => [
    { label: 'Tableau de bord', icon: 'grid', route: '/admin', isExactMatch: true },
    ...this.config.remotes.flatMap((remote) => {
      const area = remote.admin;
      if (!area) return [];
      const items = area.menuItems ?? [{ label: remote.label, path: area.paths[0] }];
      return items.map((item) => ({
        label: item.label,
        icon: adminIcon(item),
        route: `/admin/${item.path}`,
        isExactMatch: false,
      }));
    }),
  ]);
}
