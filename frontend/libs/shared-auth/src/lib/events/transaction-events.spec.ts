import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { API_ENDPOINTS } from '../config/api-endpoints';
import { authBus } from './auth-bus';
import { reloadOnTransactionChange } from './reload-on-transaction-change';
import { transactionBus } from './transaction-bus';
import { TransactionTracker } from './transaction-tracker';

const URL = API_ENDPOINTS.transactions.byId(32);

describe('transaction events', () => {
  let httpController: HttpTestingController;

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    httpController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    transactionBus.all.clear();
    vi.useRealTimers();
  });

  it('publishes "submitted", polls while pending, then publishes "settled"', () => {
    const submitted = vi.fn();
    const settled = vi.fn();
    transactionBus.on('transaction:submitted', submitted);
    transactionBus.on('transaction:settled', settled);

    TestBed.inject(TransactionTracker).track({ id: 32, status: 'PENDING' });
    expect(submitted).toHaveBeenCalledWith({ transactionId: 32 });

    httpController.expectOne(URL).flush({ id: 32, status: 'PENDING' });
    expect(settled).not.toHaveBeenCalled();

    vi.advanceTimersByTime(500);
    httpController.expectOne(URL).flush({ id: 32, status: 'SUCCESS' });
    expect(settled).toHaveBeenCalledWith({ transactionId: 32, status: 'SUCCESS' });
  });

  it('stops polling when the user signs out', () => {
    TestBed.inject(TransactionTracker).track({ id: 32, status: 'PENDING' });
    httpController.expectOne(URL).flush({ id: 32, status: 'PENDING' });

    authBus.emit('auth:logout');
    vi.advanceTimersByTime(5_000);

    httpController.expectNone(URL);
  });

  it('reloads a resource on each change, and waits for the current request before reloading', () => {
    const isLoading = signal(true);
    const reload = vi.fn().mockReturnValue(true);
    TestBed.runInInjectionContext(() => reloadOnTransactionChange({ isLoading, reload }));

    transactionBus.emit('transaction:settled', { transactionId: 1, status: 'SUCCESS' });
    TestBed.tick();
    expect(reload).not.toHaveBeenCalled();

    isLoading.set(false);
    TestBed.tick();
    expect(reload).toHaveBeenCalledTimes(1);
  });
});
