import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import {
  AsyncSubject,
  defer,
  EMPTY,
  filter,
  Observable,
  repeat,
  retry,
  take,
  takeUntil,
  tap,
  timeout,
  timer,
} from 'rxjs';

import { API_ENDPOINTS } from '../config/api-endpoints';
import { Transaction } from '../models/transaction.model';
import { authBus } from './auth-bus';
import { transactionBus } from './transaction-bus';

/** The first checks are close together (usual case), then they slow down. */
const FAST_POLL_INTERVAL_MS = 500;
const SLOW_POLL_INTERVAL_MS = 3_000;
const FAST_POLL_COUNT = 20;
const TRACKING_TIMEOUT_MS = 120_000;

/**
 * Follows an accepted operation until the backend has processed it, and publishes each step on the bus.
 * The tracking is owned by this service, so it goes on when the user leaves the page that started it.
 */
@Injectable({ providedIn: 'root' })
export class TransactionTracker {
  private readonly http = inject(HttpClient);

  /**
   * @returns the processed transaction (`SUCCESS` or `FAILED`). Errors if the result cannot be checked.
   *   Subscribing is optional: the events are published in any case.
   */
  track(accepted: Pick<Transaction, 'id' | 'status'>): Observable<Transaction> {
    const transactionId = accepted.id;
    transactionBus.emit('transaction:submitted', { transactionId });

    const result$ = new AsyncSubject<Transaction>();
    this.pollUntilSettled(transactionId)
      .pipe(
        tap(({ status }) => transactionBus.emit('transaction:settled', { transactionId, status })),
        takeUntil(this.logout$()),
      )
      .subscribe(result$);
    return result$.asObservable();
  }

  private pollUntilSettled(transactionId: number): Observable<Transaction> {
    if (transactionId === undefined) return EMPTY;

    return defer(() =>
      this.http.get<Transaction>(API_ENDPOINTS.transactions.byId(transactionId)),
    ).pipe(
      retry({ count: 3, delay: 1_000, resetOnSuccess: true }),
      repeat({
        delay: (attempt) =>
          attempt < FAST_POLL_COUNT ? timer(FAST_POLL_INTERVAL_MS) : timer(SLOW_POLL_INTERVAL_MS),
      }),
      filter((transaction) => transaction.status !== 'PENDING'),
      take(1),
      timeout({ first: TRACKING_TIMEOUT_MS }),
    );
  }

  /** Emits when the session ends: polling without a token would only produce errors. */
  private logout$(): Observable<unknown> {
    // `auth:logout` carries no payload: the handler must still emit a value for `takeUntil` to react.
    return new Observable<void>((subscriber) => {
      const onLogout = () => subscriber.next();
      authBus.on('auth:logout', onLogout);
      return () => authBus.off('auth:logout', onLogout);
    });
  }
}
