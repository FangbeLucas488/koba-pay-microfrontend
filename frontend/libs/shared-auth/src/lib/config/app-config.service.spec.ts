import { afterEach, describe, expect, it, vi } from 'vitest';

import { AppConfigService } from './app-config.service';

describe('AppConfigService runtime remotes', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('loads remote URLs and route ownership from runtime config', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          apiUrl: 'https://api.example.test/api/v1',
          remotes: [
            {
              name: 'mfe-wallet',
              entryGlobalName: 'mfe_wallet',
              entry: 'https://wallet.example.test/remoteEntry.mjs',
              label: 'Wallet',
              client: {
                exposedModule: './Routes',
                paths: ['wallet', 'transfer'],
                menuItems: [{ label: 'My wallet', path: 'wallet' }],
              },
            },
          ],
        }),
      }),
    );

    const config = new AppConfigService();
    await config.load();

    expect(config.remotes).toEqual([
      {
        name: 'mfe-wallet',
        entryGlobalName: 'mfe_wallet',
        entry: 'https://wallet.example.test/remoteEntry.mjs',
        label: 'Wallet',
        client: {
          exposedModule: './Routes',
          paths: ['wallet', 'transfer'],
          menuItems: [{ label: 'My wallet', path: 'wallet' }],
        },
      },
    ]);
  });

  it('rejects a remote that does not point to an HTTP(S) remoteEntry module', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          apiUrl: 'https://api.example.test/api/v1',
          remotes: [
            {
              name: 'unsafe',
              entryGlobalName: 'unsafe',
              entry: 'javascript:alert(1)',
              label: 'Unsafe',
              client: { exposedModule: './Routes', paths: ['unsafe'] },
            },
          ],
        }),
      }),
    );

    await expect(new AppConfigService().load()).rejects.toThrow(
      'entry must be an HTTP(S) remoteEntry.mjs URL',
    );
  });

  it('requires the remote list when initialized by the shell', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ apiUrl: 'https://api.example.test/api/v1' }),
      }),
    );

    await expect(new AppConfigService().load({ requireRemotes: true })).rejects.toThrow(
      '"remotes" is missing or is not an array',
    );
  });
});
