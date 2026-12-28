import { Injectable } from '@angular/core';

/** Shape of `config.json`. Add new runtime settings here. */
export interface AppConfig {
  /** Backend base URL, e.g. "https://api.example.com/api/v1". */
  apiUrl: string;
  /** Address of koba-shell, linked from the screen that blocks a standalone micro front-end. */
  shellUrl?: string;
  /** Runtime remotes loaded by koba-shell. Standalone micro front-ends may omit this setting. */
  remotes: RemoteAppConfig[];
}

export interface RemoteAreaConfig {
  /** Module Federation expose, for example "./Routes" or "./AdminRoutes". */
  exposedModule: string;
  /** First URL segments owned by this remote in the selected area. */
  paths: string[];
  /** Optional links shown in the shell navigation; defaults to the first owned path. */
  menuItems?: RemoteNavigationItem[];
}

export interface RemoteNavigationItem {
  label: string;
  path: string;
  queryParams?: Record<string, string>;
  fragment?: string;
}

export interface RemoteAppConfig {
  /** Shell-side identifier used with loadRemote, for example "mfe-wallet". */
  name: string;
  /** Container name declared by the remote's Module Federation configuration. */
  entryGlobalName: string;
  /** Absolute URL of the remoteEntry.mjs file. */
  entry: string;
  label: string;
  client?: RemoteAreaConfig;
  admin?: RemoteAreaConfig;
}

const CONFIG_FILE_URL = 'config.json';

/** Loads `config.json` once at startup so the same build runs on any environment. */
@Injectable({ providedIn: 'root' })
export class AppConfigService {
  private config: AppConfig | null = null;

  /** Called by the app initializer, before the first route is activated. */
  async load(options: { requireRemotes?: boolean } = {}): Promise<void> {
    // `fetch` on purpose: HTTP interceptors (base URL, auth) must not touch this request.
    const response = await fetch(CONFIG_FILE_URL, { cache: 'no-store' });
    if (!response.ok) {
      throw new Error(`Unable to load ${CONFIG_FILE_URL} (HTTP ${response.status}).`);
    }

    let loaded: Partial<AppConfig>;
    try {
      loaded = (await response.json()) as Partial<AppConfig>;
    } catch {
      throw new Error(`${CONFIG_FILE_URL} is not valid JSON.`);
    }
    if (!loaded || typeof loaded !== 'object') {
      throw new Error(`${CONFIG_FILE_URL} must contain a JSON object.`);
    }
    if (typeof loaded.apiUrl !== 'string' || loaded.apiUrl.trim() === '') {
      throw new Error(`"apiUrl" is missing or empty in ${CONFIG_FILE_URL}.`);
    }
    if (options.requireRemotes && !Array.isArray(loaded.remotes)) {
      throw new Error(`"remotes" is missing or is not an array in ${CONFIG_FILE_URL}.`);
    }
    // Strip trailing slashes: endpoints already start with "/".
    const remotes = this.parseRemotes(loaded.remotes ?? []);
    const shellUrl = typeof loaded.shellUrl === 'string' ? loaded.shellUrl.trim() : '';
    this.config = {
      apiUrl: loaded.apiUrl.trim().replace(/\/+$/, ''),
      // Rendered as a link: only http(s) is accepted.
      ...(/^https?:\/\//.test(shellUrl) ? { shellUrl } : {}),
      remotes,
    };
  }

  get apiUrl(): string {
    if (!this.config) throw new Error('AppConfigService used before load() completed.');
    return this.config.apiUrl;
  }

  /** Gateway root (`apiUrl` without its `/api/v1` suffix): the identity endpoints live there. */
  get gatewayUrl(): string {
    const apiVersionSuffix = '/api/v1';
    if (!this.apiUrl.endsWith(apiVersionSuffix)) {
      throw new Error(`"apiUrl" must end with "${apiVersionSuffix}".`);
    }
    return this.apiUrl.slice(0, -apiVersionSuffix.length);
  }

  get shellUrl(): string {
    if (!this.config) throw new Error('AppConfigService used before load() completed.');
    return this.config.shellUrl ?? 'http://localhost:4200';
  }

  get remotes(): RemoteAppConfig[] {
    if (!this.config) throw new Error('AppConfigService used before load() completed.');
    return this.config.remotes;
  }

  private parseRemotes(value: unknown): RemoteAppConfig[] {
    if (!Array.isArray(value)) {
      throw new Error(`"remotes" must be an array in ${CONFIG_FILE_URL}.`);
    }

    const names = new Set<string>();
    return value.map((remote: unknown, index: number) => {
      if (!remote || typeof remote !== 'object') {
        throw new Error(`Remote at index ${index} in ${CONFIG_FILE_URL} must be an object.`);
      }
      const candidate = remote as Partial<RemoteAppConfig>;
      if (
        typeof candidate.name !== 'string' ||
        !/^[a-zA-Z0-9_-]+$/.test(candidate.name) ||
        names.has(candidate.name)
      ) {
        throw new Error(`Remote at index ${index} has an invalid or duplicate "name".`);
      }
      if (
        typeof candidate.entryGlobalName !== 'string' ||
        !/^[a-zA-Z0-9_$-]+$/.test(candidate.entryGlobalName)
      ) {
        throw new Error(`Remote "${candidate.name}" has an invalid "entryGlobalName".`);
      }
      if (typeof candidate.label !== 'string' || candidate.label.trim() === '') {
        throw new Error(`Remote "${candidate.name}" is missing its "label".`);
      }
      if (typeof candidate.entry !== 'string') {
        throw new Error(`Remote "${candidate.name}" is missing its "entry" URL.`);
      }

      let entryUrl: URL;
      try {
        entryUrl = new URL(candidate.entry);
      } catch {
        throw new Error(`Remote "${candidate.name}" has an invalid "entry" URL.`);
      }
      if (
        !['http:', 'https:'].includes(entryUrl.protocol) ||
        !entryUrl.pathname.endsWith('/remoteEntry.mjs')
      ) {
        throw new Error(`Remote "${candidate.name}" entry must be an HTTP(S) remoteEntry.mjs URL.`);
      }

      const client = this.parseRemoteArea(candidate.name, 'client', candidate.client);
      const admin = this.parseRemoteArea(candidate.name, 'admin', candidate.admin);
      if (!client && !admin) {
        throw new Error(`Remote "${candidate.name}" must define client paths, admin paths, or both.`);
      }
      names.add(candidate.name);
      return {
        name: candidate.name,
        entryGlobalName: candidate.entryGlobalName,
        entry: entryUrl.toString(),
        label: candidate.label.trim(),
        ...(client ? { client } : {}),
        ...(admin ? { admin } : {}),
      };
    });
  }

  private parseRemoteArea(
    remoteName: string,
    areaName: string,
    value: unknown,
  ): RemoteAreaConfig | undefined {
    if (value === undefined) return undefined;
    if (!value || typeof value !== 'object') {
      throw new Error(`Remote "${remoteName}" "${areaName}" config must be an object.`);
    }
    const area = value as Partial<RemoteAreaConfig>;
    if (
      typeof area.exposedModule !== 'string' ||
      !/^\.\/[a-zA-Z0-9_-]+$/.test(area.exposedModule)
    ) {
      throw new Error(`Remote "${remoteName}" "${areaName}" has an invalid "exposedModule".`);
    }
    if (
      !Array.isArray(area.paths) ||
      area.paths.length === 0 ||
      area.paths.some((path) => typeof path !== 'string' || !/^[a-zA-Z0-9_-]+$/.test(path))
    ) {
      throw new Error(`Remote "${remoteName}" "${areaName}" must list valid path segments.`);
    }
    const paths = [...new Set(area.paths)];
    const menuItems = this.parseMenuItems(remoteName, areaName, area.menuItems, paths);
    return {
      exposedModule: area.exposedModule,
      paths,
      ...(menuItems ? { menuItems } : {}),
    };
  }

  private parseMenuItems(
    remoteName: string,
    areaName: string,
    value: unknown,
    paths: string[],
  ): RemoteNavigationItem[] | undefined {
    if (value === undefined) return undefined;
    if (!Array.isArray(value)) {
      throw new Error(`Remote "${remoteName}" "${areaName}" menuItems must be an array.`);
    }

    return value.map((item: unknown, index: number) => {
      if (!item || typeof item !== 'object') {
        throw new Error(`Remote "${remoteName}" "${areaName}" menu item ${index} must be an object.`);
      }
      const candidate = item as Partial<RemoteNavigationItem>;
      if (
        typeof candidate.label !== 'string' ||
        candidate.label.trim() === '' ||
        typeof candidate.path !== 'string' ||
        !/^[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*$/.test(candidate.path) ||
        !paths.includes(candidate.path.split('/')[0])
      ) {
        throw new Error(`Remote "${remoteName}" "${areaName}" menu item ${index} has an invalid label or path.`);
      }
      if (
        candidate.queryParams !== undefined &&
        (!candidate.queryParams ||
          typeof candidate.queryParams !== 'object' ||
          Object.values(candidate.queryParams).some((value) => typeof value !== 'string'))
      ) {
        throw new Error(`Remote "${remoteName}" "${areaName}" menu item ${index} has invalid queryParams.`);
      }
      if (candidate.fragment !== undefined && typeof candidate.fragment !== 'string') {
        throw new Error(`Remote "${remoteName}" "${areaName}" menu item ${index} has an invalid fragment.`);
      }
      return {
        label: candidate.label.trim(),
        path: candidate.path,
        ...(candidate.queryParams ? { queryParams: candidate.queryParams } : {}),
        ...(candidate.fragment ? { fragment: candidate.fragment } : {}),
      };
    });
  }
}
