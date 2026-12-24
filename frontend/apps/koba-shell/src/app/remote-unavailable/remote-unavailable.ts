import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Icon, PageHeader } from '@koba/shared-ui';

/** Fallback screen of a route whose micro front-end could not be downloaded. */
@Component({
  selector: 'app-remote-unavailable',
  imports: [Icon, PageHeader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-7' },
  template: `
    <app-page-header [title]="featureName()" subtitle="Service momentanément indisponible." />
    <section class="card flex flex-col items-start gap-5 p-5 sm:p-8">
      <div class="alert-danger" role="alert">
        <app-icon name="alert-triangle" />
        <span>Ce module n’a pas pu être chargé. Le reste de l’application reste utilisable.</span>
      </div>
      <button type="button" class="btn btn-primary" (click)="retry()">Réessayer</button>
    </section>
  `,
})
export class RemoteUnavailable {
  /** Bound from the route `data` (see `withComponentInputBinding`). */
  readonly featureName = input.required<string>();

  /** A failed federated import stays cached: only a page reload really downloads the remote again. */
  protected retry(): void {
    window.location.reload();
  }
}
