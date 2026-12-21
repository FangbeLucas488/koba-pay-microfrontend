import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideArrowDown,
  lucideArrowLeftRight,
  lucideArrowUp,
  lucideBell,
  lucideCheck,
  lucideCircleAlert,
  lucideEye,
  lucideEyeOff,
  lucideHistory,
  lucideInfo,
  lucideLayoutGrid,
  lucideLogOut,
  lucideMenu,
  lucidePencil,
  lucidePlus,
  lucideSearch,
  lucideTrash2,
  lucideTriangleAlert,
  lucideUndo2,
  lucideUser,
  lucideUsers,
  lucideX,
  lucideWallet,
  lucideWalletCards,
} from '@ng-icons/lucide';

const ICON_MAP = {
  plus: 'lucidePlus',
  eye: 'lucideEye',
  'eye-off': 'lucideEyeOff',
  trash: 'lucideTrash2',
  'alert-triangle': 'lucideTriangleAlert',
  undo: 'lucideUndo2',
  search: 'lucideSearch',
  wallet: 'lucideWallet',
  'wallet-admin': 'lucideWalletCards',
  'arrow-down': 'lucideArrowDown',
  'arrow-up': 'lucideArrowUp',
  bell: 'lucideBell',
  grid: 'lucideLayoutGrid',
  history: 'lucideHistory',
  logout: 'lucideLogOut',
  pencil: 'lucidePencil',
  swap: 'lucideArrowLeftRight',
  user: 'lucideUser',
  users: 'lucideUsers',
  menu: 'lucideMenu',
  close: 'lucideX',
  check: 'lucideCheck',
  'alert-circle': 'lucideCircleAlert',
  info: 'lucideInfo',
} as const;

export type IconName = keyof typeof ICON_MAP;

@Component({
  selector: 'app-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIcon],
  viewProviders: [
    provideIcons({
      lucideArrowDown,
      lucideArrowLeftRight,
      lucideArrowUp,
      lucideBell,
      lucideCheck,
      lucideCircleAlert,
      lucideEye,
      lucideEyeOff,
      lucideHistory,
      lucideInfo,
      lucideLayoutGrid,
      lucideLogOut,
      lucideMenu,
      lucidePencil,
      lucidePlus,
      lucideSearch,
      lucideTrash2,
      lucideTriangleAlert,
      lucideUndo2,
      lucideUser,
      lucideUsers,
      lucideWallet,
      lucideX,
      lucideWalletCards,
    }),
  ],
  // The box is sized by the host itself (not only by the inner svg) and never shrinks in a flex row, so an icon
  // keeps the same footprint whatever its container does; `size` is in px (default 20, 24 for large buttons).
  host: {
    'aria-hidden': 'true',
    '[style.width.px]': 'size()',
    '[style.height.px]': 'size()',
  },
  template: `<ng-icon
    [name]="iconName()"
    [size]="size().toString()"
    [strokeWidth]="strokeWidth()"
  />`,
  styles: `
    :host {
      display: inline-flex;
      flex: none;
      align-items: center;
      justify-content: center;
      line-height: 0;
    }
  `,
})
export class Icon {
  /** Icon to draw. All icons come from `@ng-icons/lucide`; add new ones to `ICON_MAP` and `provideIcons`. */
  readonly name = input.required<IconName>();
  /** Width and height in px. */
  readonly size = input<number>(20);
  readonly strokeWidth = input<number>(1.8);

  protected readonly iconName = computed(() => ICON_MAP[this.name()]);
}
