import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';

declare const __webpack_public_path__: string;

const STYLESHEET_ID = 'mfe-transactions-styles';

/** Root of the screens of this remote: scopes its styles and loads them from the remote's own origin. */
@Component({
  selector: 'app-transactions-remote-root',
  imports: [RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'data-mfe': 'transactions', class: 'contents' },
  template: '<router-outlet />',
})
export class RemoteRoot {
  constructor() {
    const document = inject(DOCUMENT);
    if (typeof __webpack_public_path__ === 'undefined' || document.getElementById(STYLESHEET_ID)) return;

    const link = document.createElement('link');
    link.id = STYLESHEET_ID;
    link.rel = 'stylesheet';
    link.href = `${__webpack_public_path__}remote.css`;
    document.head.appendChild(link);
  }
}
