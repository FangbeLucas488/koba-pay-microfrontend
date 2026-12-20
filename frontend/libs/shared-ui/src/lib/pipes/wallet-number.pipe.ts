import { Pipe, PipeTransform } from '@angular/core';

import { walletNumber } from '../utils/wallet.util';

@Pipe({ name: 'walletNumber' })
export class WalletNumberPipe implements PipeTransform {
  transform(walletId: number): string {
    return walletNumber(walletId);
  }
}
