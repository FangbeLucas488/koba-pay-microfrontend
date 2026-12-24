import { describe, expect, it, vi } from 'vitest';

import { RemoteUnavailable } from '../remote-unavailable/remote-unavailable';
import { loadRemoteRoutes } from './load-remote-routes';

describe('loadRemoteRoutes', () => {
  it('returns the routes of the remote when it answers', async () => {
    const routes = [{ path: 'transactions' }];

    await expect(loadRemoteRoutes(() => Promise.resolve(routes), 'Historique')()).resolves.toBe(routes);
  });

  it('returns the fallback route when the remote cannot be loaded', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    const [fallback] = await loadRemoteRoutes(() => Promise.reject(new Error('offline')), 'Historique')();

    expect(fallback.component).toBe(RemoteUnavailable);
    expect(fallback.data).toEqual({ featureName: 'Historique' });
  });
});
