import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { ToastService } from '../../services/toast.service';
import { ToastContainer } from '../toast-container/toast-container';
import { Icon, IconName } from './icon';

const ALL_ICONS: readonly IconName[] = [
  'plus',
  'eye',
  'eye-off',
  'trash',
  'alert-triangle',
  'undo',
  'search',
  'wallet',
  'wallet-admin',
  'arrow-down',
  'arrow-up',
  'bell',
  'grid',
  'history',
  'logout',
  'pencil',
  'swap',
  'user',
  'users',
  'menu',
  'close',
  'check',
  'alert-circle',
  'info',
];

describe('Icon', () => {
  let fixture: ComponentFixture<Icon>;

  beforeEach(() => {
    fixture = TestBed.createComponent(Icon);
  });

  it.each(ALL_ICONS)('renders an svg for "%s"', (name) => {
    fixture.componentRef.setInput('name', name);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('svg')).not.toBeNull();
  });

  it('reserves a fixed square box that never shrinks in a flex row', () => {
    fixture.componentRef.setInput('name', 'plus');
    fixture.componentRef.setInput('size', 18);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;

    expect(host.style.width).toBe('18px');
    expect(host.style.height).toBe('18px');
    expect(host.getAttribute('aria-hidden')).toBe('true');
  });

  it('defaults to 20px', () => {
    fixture.componentRef.setInput('name', 'plus');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).style.width).toBe('20px');
  });
});

describe('ToastContainer icons', () => {
  it('uses ng-icons (no inline svg path) for each toast kind and the close button', () => {
    const fixture = TestBed.createComponent(ToastContainer);
    const toasts = TestBed.inject(ToastService);
    toasts.success('Ok');
    toasts.error('Oups');
    toasts.info('Info');
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    // 3 kind icons + 3 close buttons, all rendered by <app-icon>.
    expect(host.querySelectorAll('app-icon')).toHaveLength(6);
    expect(host.querySelectorAll('svg')).toHaveLength(6);
  });
});
