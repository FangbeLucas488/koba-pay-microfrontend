import { loadRemote } from '@module-federation/enhanced/runtime';
import { Routes } from '@angular/router';
import { inject } from '@angular/core';

import { AppConfigService, RemoteAreaConfig } from '@koba/shared-auth';
import { loadRemoteRoutes } from './load-remote-routes';
import { remoteOwns } from './remote-matchers';

type RemoteArea = 'client' | 'admin';
type ExposedRoutes = { remoteRoutes?: Routes; adminRoutes?: Routes };

function configuredRoutes(area: RemoteArea): Routes {
  const remotes = inject(AppConfigService).remotes;
  return remotes.flatMap((remote) => {
    const areaConfig = remote[area];
    if (!areaConfig) return [];
    return [
      {
        matcher: remoteOwns(...areaConfig.paths),
        loadChildren: loadRemoteRoutes(
          () => loadExposedRoutes(remote.name, areaConfig, area),
          remote.label,
        ),
      },
    ];
  });
}

async function loadExposedRoutes(
  remoteName: string,
  areaConfig: RemoteAreaConfig,
  area: RemoteArea,
): Promise<Routes> {
  const exposed = await loadRemote<ExposedRoutes>(`${remoteName}/${areaConfig.exposedModule.slice(2)}`);
  const routes = area === 'admin' ? exposed?.adminRoutes : exposed?.remoteRoutes;
  if (!routes) throw new Error(`Remote "${remoteName}" did not expose its ${area} routes.`);
  return routes;
}

export const loadConfiguredClientRoutes = (): Routes => configuredRoutes('client');
export const loadConfiguredAdminRoutes = (): Routes => [
  {
    path: '',
    pathMatch: 'full',
    title: 'Tableau de bord',
    loadComponent: () => import('../admin/dashboard/admin-dashboard').then((module) => module.AdminDashboard),
  },
  ...configuredRoutes('admin'),
];
