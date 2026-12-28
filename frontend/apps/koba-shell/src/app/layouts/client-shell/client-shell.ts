import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { IsActiveMatchOptions, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { AuthService } from '../../session/auth.service';
import { AppConfigService, RemoteNavigationItem } from '@koba/shared-auth';
import { BrandMark, Icon, ResponsiveSidebar, IconName } from '@koba/shared-ui';

interface ClientNavigationItem {
  label: string;
  icon: IconName;
  route: string;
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

function clientIcon(item: RemoteNavigationItem): IconName {
  if (item.path === 'wallet') return 'wallet';
  if (item.path === 'operation') {
    return item.queryParams?.['mode'] === 'withdrawal' ? 'arrow-up' : 'arrow-down';
  }
  if (item.path === 'transactions') return 'history';
  if (item.path === 'transfer') return 'swap';
  return 'grid';
}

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
      @for (item of navigationItems(); track item.label) {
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
  private readonly config = inject(AppConfigService);
  protected readonly navigationItems = computed<ClientNavigationItem[]>(() =>
    this.config.remotes.flatMap((remote) => {
      const area = remote.client;
      if (!area) return [];
      const items = area.menuItems ?? [{ label: remote.label, path: area.paths[0] }];
      return items.map((item) => ({
        ...item,
        icon: clientIcon(item),
        route: `/${item.path}`,
        activeOptions: {
          ...BASE_MATCH,
          queryParams: item.queryParams ? 'subset' : 'ignored',
          fragment: item.queryParams ? 'ignored' : 'exact',
        },
      }));
    }),
  );
}
