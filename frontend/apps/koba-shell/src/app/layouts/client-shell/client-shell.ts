import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { IsActiveMatchOptions, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { AuthService } from '../../session/auth.service';
import { BrandMark, Icon, ResponsiveSidebar, IconName } from '@koba/shared-ui';

interface ClientNavigationItem {
  label: string;
  icon: IconName;
  /** `null` for entries without a screen in the current design. */
  route: string | null;
  queryParams?: Record<string, string>;
  fragment?: string;
  activeOptions: IsActiveMatchOptions;
}

const BASE_MATCH: IsActiveMatchOptions = {
  paths: 'exact',
  queryParams: 'ignored',
  fragment: 'ignored',
  matrixParams: 'ignored',
};

const CLIENT_NAVIGATION: readonly ClientNavigationItem[] = [
  {
    label: 'Portefeuille',
    icon: 'wallet',
    route: '/wallet',
    activeOptions: { ...BASE_MATCH, fragment: 'exact' },
  },
  {
    label: 'Dépôt',
    icon: 'arrow-down',
    route: '/operation',
    queryParams: { mode: 'deposit' },
    activeOptions: { ...BASE_MATCH, queryParams: 'subset' },
  },
  {
    label: 'Retrait',
    icon: 'arrow-up',
    route: '/operation',
    queryParams: { mode: 'withdrawal' },
    activeOptions: { ...BASE_MATCH, queryParams: 'subset' },
  },
  {
    label: 'Historique',
    icon: 'history',
    route: '/transactions',
    activeOptions: { ...BASE_MATCH, fragment: 'exact' },
  },
  {
    label: 'Transfert',
    icon: 'swap',
    route: '/transfer',
    activeOptions: { ...BASE_MATCH, fragment: 'exact' },
  },
];

/** Layout of the client area: white sidebar + routed page. */
@Component({
  selector: 'app-client-shell',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, BrandMark, Icon, ResponsiveSidebar],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex min-h-screen flex-col bg-ground lg:flex-row' },
  template: `
    <app-responsive-sidebar label="Navigation principale">
      <app-brand-mark brand variant="client" />
      <app-brand-mark brand-desktop variant="client" />
      @for (item of navigationItems; track item.label) {
        @if (item.route) {
          <a
            class="nav-item nav-item-admin"
            ariaCurrentWhenActive="page"
            routerLinkActive
            [routerLink]="item.route"
            [queryParams]="item.queryParams"
            [fragment]="item.fragment"
            [routerLinkActiveOptions]="item.activeOptions"
          >
            <app-icon [name]="item.icon" />
            {{ item.label }}
          </a>
        } @else {
          <a class="nav-item nav-item-client" href="#" (click)="$event.preventDefault()">
            <app-icon [name]="item.icon" />
            {{ item.label }}
          </a>
        }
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
export class ClientShell {
  protected readonly authService = inject(AuthService);
  protected readonly navigationItems = CLIENT_NAVIGATION;
}
