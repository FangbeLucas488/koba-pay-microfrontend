import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { Icon } from '../icon/icon';

/** Blocking screen of a micro front-end opened directly, without the authentication of koba-shell. */
@Component({
  selector: 'app-auth-required',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex min-h-screen items-center justify-center bg-ground p-4' },
  template: `
    <main class="card flex w-full max-w-md flex-col items-start gap-5 p-5 sm:p-8">
      <h1 class="text-2xl font-bold">Authentification requise</h1>
      <div class="alert-danger" role="alert">
        <app-icon name="alert-triangle" />
        <span>Ce module n’est pas accessible directement. Connectez-vous depuis KobaPay.</span>
      </div>
      <a class="btn btn-primary" [href]="shellUrl()">Se connecter</a>
    </main>
  `,
})
export class AuthRequired {
  /** Bound from the route `resolve` (see `withComponentInputBinding`). */
  readonly shellUrl = input.required<string>();
}
