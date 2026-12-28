import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { AppConfigService } from '@koba/shared-auth';
import { AdminDashboard } from '../admin/dashboard/admin-dashboard';
import { loadConfiguredAdminRoutes } from './remote-area-routes';

describe('loadConfiguredAdminRoutes', () => {
  it('loads the dashboard at the admin root', async () => {
    TestBed.configureTestingModule({
      providers: [{ provide: AppConfigService, useValue: { remotes: [] } }],
    });

    const routes = TestBed.runInInjectionContext(loadConfiguredAdminRoutes);
    const dashboardRoute = routes[0];

    expect(dashboardRoute.path).toBe('');
    expect(dashboardRoute.pathMatch).toBe('full');
    await expect(dashboardRoute.loadComponent?.()).resolves.toBe(AdminDashboard);
  });
});
