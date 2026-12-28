import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '@koba/shared-ui';

import { AuthService } from '../session/auth.service';

/** Shown when the API answers 403. The session is kept: the user only lacks the right. */
@Component({
  selector: 'app-forbidden',
  imports: [Icon, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex min-h-screen items-center justify-center bg-ground p-4' },
  template: `
    <main class="card flex w-full max-w-md flex-col items-start gap-5 p-5 sm:p-8">
      <h1 class="text-2xl font-bold">Accès refusé</h1>
      <div class="alert-danger" role="alert">
        <app-icon name="alert-triangle" />
        <span>Votre compte n’a pas le droit d’effectuer cette action ou de voir cet écran.</span>
      </div>
      <div class="flex flex-wrap gap-3">
        <a class="btn btn-primary" [routerLink]="authService.homeRoute()">Retour à l’accueil</a>
        <button type="button" class="btn" (click)="authService.logout()">Se déconnecter</button>
      </div>
    </main>
  `,
})
export class Forbidden {
  protected readonly authService = inject(AuthService);
}
