import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { form, FormField, submit, validate } from '@angular/forms/signals';
import { Router } from '@angular/router';
import { firstValueFrom, Observable } from 'rxjs';

import {
  CLIENT_QUICK_AMOUNTS,
  extractErrorMessage,
  Transaction,
  TransactionTracker,
} from '@koba/shared-auth';
import { ClientWalletStore } from '../../services/client-wallet.store';
import {
  AmountField,
  FcfaPipe,
  FieldError,
  Icon,
  Loader,
  PageHeader,
  QuickAmounts,
  StatusMessage,
  ToastService,
} from '@koba/shared-ui';
import { TransferService } from '../../services/transfer.service';

interface TransferFormModel {
  recipientPhoneNumber: string;
  amount: string;
}

/** Same rule as the backend: optional +225 / 00225 prefix followed by 10 digits. */
const PHONE_PATTERN = /^(?:\+225|00225)?\d{10}$/;
const GENERIC_ERROR = 'Le transfert a échoué. Réessayez.';

/** Removes the separators people type in a phone number ("07 01 02 03 04", "07-01-02-03-04"). */
function cleanPhoneNumber(rawPhoneNumber: string): string {
  return rawPhoneNumber.replace(/[\s.\-()]/g, '');
}

@Component({
  selector: 'app-transfer',
  imports: [
    FormField,
    PageHeader,
    AmountField,
    QuickAmounts,
    FieldError,
    StatusMessage,
    Icon,
    FcfaPipe,
    Loader,
  ],
  templateUrl: './transfer.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-8' },
})
export class Transfer {
  private readonly router = inject(Router);
  private readonly transferService = inject(TransferService);
  protected readonly walletStore = inject(ClientWalletStore);
  private readonly toast = inject(ToastService);
  private readonly tracker = inject(TransactionTracker);

  private readonly transferModel = signal<TransferFormModel>({
    recipientPhoneNumber: '',
    amount: '',
  });

  protected readonly transferForm = form(this.transferModel, (path) => {
    validate(path.recipientPhoneNumber, ({ value }) => {
      const phoneNumber = cleanPhoneNumber(value());
      if (!phoneNumber)
        return {
          kind: 'required',
          message: 'Saisissez le numéro du destinataire.',
        };
      return PHONE_PATTERN.test(phoneNumber)
        ? null
        : {
            kind: 'pattern',
            message: 'Numéro ivoirien invalide (10 chiffres).',
          };
    });
    validate(path.amount, ({ value }) => {
      if (!value()) return { kind: 'required', message: 'Saisissez un montant.' };
      const amount = Number(value());
      if (Number.isNaN(amount) || amount <= 0) {
        return { kind: 'min', message: 'Le montant doit être supérieur à 0.' };
      }
      if (!Number.isInteger(amount)) {
        return {
          kind: 'integer',
          message: 'Le montant doit être un nombre entier.',
        };
      }
      return amount > (this.walletStore.wallet()?.balance ?? 0)
        ? {
            kind: 'insufficientFunds',
            message: 'Solde insuffisant pour ce transfert.',
          }
        : null;
    });
  });

  protected readonly amountValue = computed(() => {
    const amount = Number(this.transferModel().amount);
    return Number.isFinite(amount) && amount > 0 ? amount : 0;
  });
  /** There are no fees on a transfer: the sender is debited exactly the typed amount. */
  protected readonly balanceAfterTransfer = computed(
    () => (this.walletStore.wallet()?.balance ?? 0) - this.amountValue(),
  );
  protected readonly recipientDisplay = computed(() => {
    const phoneNumber = cleanPhoneNumber(this.transferModel().recipientPhoneNumber);
    return phoneNumber || '—';
  });

  protected readonly quickAmounts = CLIENT_QUICK_AMOUNTS;
  protected readonly submissionError = signal<string | null>(null);
  protected readonly isSubmitting = signal(false);

  protected selectQuickAmount(amount: number): void {
    this.transferForm.amount().value.set(String(amount));
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();
    if (this.isSubmitting()) return; // Guards against a double click while the request is in flight.
    void submit(this.transferForm, async () => {
      if (!this.walletStore.wallet()) return;
      this.submissionError.set(null);
      this.isSubmitting.set(true);
      const { recipientPhoneNumber, amount } = this.transferModel();
      try {
        const sentTransaction = await firstValueFrom(
          this.transferService.send({
            recipientPhoneNumber: cleanPhoneNumber(recipientPhoneNumber),
            amount: Number(amount),
          }),
        );
        this.reportFailure(this.tracker.track(sentTransaction));
        const formattedAmount = new Intl.NumberFormat('fr-FR').format(Number(amount));
        const counterparty = sentTransaction.counterparty;
        const recipientName = counterparty
          ? `${counterparty.firstName} ${counterparty.lastName}`
          : 'votre destinataire';
        this.toast.info(
          'Demande de transfert prise en compte',
          `${formattedAmount} FCFA vers ${recipientName} : traitement en cours.`,
        );
        await this.router.navigate(['/transactions']);
      } catch (error) {
        this.submissionError.set(this.toErrorMessage(error));
      } finally {
        this.isSubmitting.set(false);
      }
    });
  }

  private reportFailure(result$: Observable<Transaction>): void {
    result$.subscribe({
      next: (transaction) => {
        if (transaction.status !== 'FAILED') return;
        this.toast.error(
          'Transfert échoué',
          transaction.failureReason ?? 'Le mouvement du portefeuille a échoué.',
        );
      },
      error: () => {
        this.toast.error(
          'Vérification indisponible',
          'Le transfert a été accepté, mais son résultat n’a pas pu être vérifié. Consultez votre historique.',
        );
      },
    });
  }

  /** Maps errors that can happen before the asynchronous wallet movement begins. */
  private toErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      switch (error.status) {
        case 0:
          return 'Impossible de joindre le serveur. Vérifiez votre connexion.';
        case 404:
          return 'Un des portefeuilles est introuvable. Réessayez plus tard.';
        case 409:
          // Unknown recipient, transfer to oneself, or concurrent balance update:
          // the backend message is already explicit and in French.
          return extractErrorMessage(error, 'Le transfert n’a pas pu aboutir. Réessayez.');
      }
    }
    return extractErrorMessage(error, GENERIC_ERROR);
  }
}
