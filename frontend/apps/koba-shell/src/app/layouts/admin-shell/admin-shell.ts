import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { AuthService } from '../../session/auth.service';
import { BrandMark, Icon, ResponsiveSidebar, IconName } from '@koba/shared-ui';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

interface AdminNavigationItem {
  label: string;
  icon: IconName;
  route: string;
  /** The dashboard link must only be active on its exact URL. */
  isExactMatch: boolean;
}

const ADMIN_NAVIGATION: readonly AdminNavigationItem[] = [
  {
    label: 'Tableau de bord',
    icon: 'grid',
    route: '/admin',
    isExactMatch: true,
  },
  {
    label: 'Utilisateurs',
    icon: 'users',
    route: '/admin/users',
    isExactMatch: false,
  },
  {
    label: 'Portefeuilles',
    icon: 'wallet-admin',
    route: '/admin/wallets',
    isExactMatch: false,
  },
  {
    label: 'Transactions',
    icon: 'swap',
    route: '/admin/transactions',
    isExactMatch: false,
  },
];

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
      @for (item of navigationItems; track item.route) {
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
  protected readonly navigationItems = ADMIN_NAVIGATION;
}
