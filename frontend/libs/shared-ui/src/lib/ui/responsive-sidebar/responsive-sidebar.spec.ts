import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';

import { ResponsiveSidebar } from './responsive-sidebar';

@Component({
  imports: [ResponsiveSidebar],
  template: `
    <app-responsive-sidebar label="Navigation test">
      <span brand>Logo</span>
      <a href="#link">Lien</a>
      <button footer type="button">Déconnexion</button>
    </app-responsive-sidebar>
  `,
})
class Host {}

describe('ResponsiveSidebar', () => {
  let fixture: ComponentFixture<Host>;
  const element = () => fixture.nativeElement as HTMLElement;
  const menuButton = () => element().querySelector<HTMLButtonElement>('header button')!;
  const panel = () => element().querySelector('nav')!;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: '**', children: [] }])],
    });
    fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
  });

  it('is closed by default, with an accessible menu button', () => {
    expect(menuButton().getAttribute('aria-expanded')).toBe('false');
    expect(menuButton().getAttribute('aria-label')).toBe('Ouvrir le menu');
    expect(panel().getAttribute('aria-label')).toBe('Navigation test');
    expect(panel().classList).toContain('-translate-x-full');
  });

  it('opens and closes with the menu button', () => {
    menuButton().click();
    fixture.detectChanges();
    expect(menuButton().getAttribute('aria-expanded')).toBe('true');
    expect(panel().classList).toContain('translate-x-0');

    menuButton().click();
    fixture.detectChanges();
    expect(menuButton().getAttribute('aria-expanded')).toBe('false');
  });

  it('closes on Escape, on backdrop click and after a navigation', async () => {
    const open = () => {
      menuButton().click();
      fixture.detectChanges();
    };

    open();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    expect(menuButton().getAttribute('aria-expanded')).toBe('false');

    open();
    element().querySelector<HTMLElement>('[aria-hidden="true"].fixed')!.click();
    fixture.detectChanges();
    expect(menuButton().getAttribute('aria-expanded')).toBe('false');

    open();
    await TestBed.inject(Router).navigateByUrl('/somewhere');
    fixture.detectChanges();
    expect(menuButton().getAttribute('aria-expanded')).toBe('false');
  });
});
