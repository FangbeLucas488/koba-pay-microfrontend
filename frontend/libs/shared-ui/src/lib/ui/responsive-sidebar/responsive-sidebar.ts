import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

import { Icon } from '../icon/icon';

/**
 * Navigation frame shared by the client and admin layouts.
 * - From `lg` (1024px): a fixed-width sidebar that stays in view while the page scrolls.
 * - Below `lg`: a sticky top bar (brand + menu button) and an off-canvas drawer that closes on navigation,
 *   on Escape and on a click outside.
 *
 * Projected content: `[brand]` = logo, default slot = links, `[footer]` = bottom actions (logout).
 */
@Component({
  selector: 'app-responsive-sidebar',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block lg:w-64 lg:flex-none',
    '(document:keydown.escape)': 'close()',
  },
  template: `
    <!-- Top bar (below lg) -->
    <header
      class="sticky top-0 z-30 flex items-center justify-between gap-3 bg-green-950 px-4 py-3 text-white lg:hidden"
    >
      <div class="min-w-0"><ng-content select="[brand]" /></div>
      <button
        type="button"
        class="flex size-11 flex-none cursor-pointer items-center justify-center rounded-md text-white hover:bg-green-800"
        [attr.aria-expanded]="isOpen()"
        aria-controls="app-sidebar-panel"
        [attr.aria-label]="isOpen() ? 'Fermer le menu' : 'Ouvrir le menu'"
        (click)="toggle()"
      >
        <app-icon [name]="isOpen() ? 'close' : 'menu'" [size]="24" />
      </button>
    </header>

    @if (isOpen()) {
      <div
        class="fixed inset-0 z-40 bg-ink/55 lg:hidden"
        aria-hidden="true"
        (click)="close()"
      ></div>
    }

    <nav
      id="app-sidebar-panel"
      class="fixed inset-y-0 left-0 z-50 flex w-[min(18rem,85vw)] flex-col justify-between gap-8 overflow-y-auto bg-green-950 px-5 py-7 text-white transition-transform duration-200 motion-reduce:transition-none lg:sticky lg:top-0 lg:z-auto lg:h-screen lg:w-64 lg:translate-x-0"
      [class]="isOpen() ? 'translate-x-0' : '-translate-x-full max-lg:invisible'"
      [attr.aria-label]="label()"
    >
      <div class="flex flex-col gap-8">
        <div class="hidden lg:block"><ng-content select="[brand-desktop]" /></div>
        <div class="flex flex-col gap-1"><ng-content /></div>
      </div>
      <div><ng-content select="[footer]" /></div>
    </nav>
  `,
})
export class ResponsiveSidebar {
  /** Accessible name of the navigation landmark. */
  readonly label = input.required<string>();

  protected readonly isOpen = signal(false);

  constructor() {
    inject(Router)
      .events.pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe(() => this.close());
  }

  protected toggle(): void {
    this.isOpen.update((open) => !open);
  }

  protected close(): void {
    this.isOpen.set(false);
  }
}
