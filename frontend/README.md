# KobaPay — Front-end micro-frontends

Angular 22 + Module Federation + Nx 23 + Tailwind CSS 4.

La racine ne contient que **Nx**, son plugin ESLint et ce qu'il faut pour l'exécuter. Chaque application a son `package.json`, son `package-lock.json`,
ses `node_modules` et ses fichiers de build. Il n'y a pas de workspace npm.

Les librairies de `libs/` sont gérées par Nx et livrées en sources : ni dépendances, ni `node_modules`, ni build.
Leur `package.json` ne sert qu'à les nommer et à exposer leur point d'entrée.

| Projet              | Port | Rôle                                                             |
| ------------------- | ---- | ---------------------------------------------------------------- |
| `apps/koba-shell`   | 4200 | Hôte : login, layouts, dashboard admin, session Keycloak         |
| `apps/mfe-wallet`   | 4201 | Portefeuille, dépôt/retrait, transfert, admin utilisateurs       |
| `apps/mfe-transactions` | 4202 | Historique, admin transactions                               |
| `libs/shared-auth`  | –    | Contrat commun : bus Mitt, session, intercepteur JWT, guards, modèles  |
| `libs/shared-ui`    | –    | Composants UI, pipes, thème                                      |

## Commandes (depuis la racine)

```bash
npm install        # installe Nx et son plugin ESLint
npm run setup      # installe chaque application
npm start          # shell + 2 remotes
npm test
npm run lint
npm run build      # apps/<app>/dist
```

Un projet seul : `cd apps/mfe-wallet && npm ci && npm run build`.

Chaque app lie les libs dans ses `node_modules` (`file:../../libs/...`, `preserveSymlinks`) et les compile avec ses
propres dépendances. Une dépendance utilisée par une lib doit donc être déclarée dans **chaque** app.

Tests et lint des libs : `npx nx test @koba/shared-ui`, `npx nx lint @koba/shared-ui`. Ils utilisent l'outillage
de `apps/koba-shell` (`vitest.libs.config.mts`, `eslint.libs.config.mjs`), qui doit être installé.

En dev, le shell se recharge tout seul ; après une modification dans un remote, rafraîchir la page à la main
(le rechargement automatique des remotes faisait boucler la page du shell).

Ajouter une dépendance : dans le dossier du projet concerné (`npm install <paquet>`), jamais à la racine.

## Frontières entre projets

`@nx/enforce-module-boundaries` (`eslint.config.mjs` à la racine) tourne avec `lint` de chaque projet :
une application ne dépend que des librairies, jamais d'une autre application. Seule exception : le shell peut faire
`import()` des routes exposées (`mfe-*/Routes`, `mfe-*/AdminRoutes`). `tsconfig.base.json` sert uniquement à Nx
pour relier ces noms aux projets ; une nouvelle route exposée doit être ajoutée dans les deux fichiers.

## JWT par bus d'événements (Mitt)

Seul le shell parle à Keycloak. Le refresh token ne quitte jamais le shell.

| Événement              | Sens           | Quand                                          |
| ---------------------- | -------------- | ---------------------------------------------- |
| `auth:login`           | shell → MFE    | connexion, ou réponse à `session-request`      |
| `auth:token-refreshed` | shell → MFE    | nouveau jeton ou profil                        |
| `auth:logout`          | shell → MFE    | déconnexion, session expirée, autre onglet     |
| `auth:session-request` | MFE → shell    | remote chargé après le login (Mitt ne rejoue pas) |
| `auth:token-request`   | MFE → shell    | jeton bientôt expiré ou 401                    |
| `auth:unauthorized`    | MFE → shell    | 401 même avec un jeton neuf                    |

Chaque remote fournit à la racine de ses routes son `SessionStore`, son `HttpClient` et ses services
(`remote-entry/remote.providers.ts`). Un nouveau service HTTP d'un remote doit y être ajouté, sinon il utilise
le `HttpClient` du shell.

## Module Federation

- Chaque app a son `webpack.config.js`. Sont partagés en singleton : Angular, RxJS, `@koba/shared-*`.
- Le shell ne compile aucun fichier des remotes (types déclarés dans `src/remotes.d.ts`).
- Chaque remote livre son CSS (`remote.css`), limité à son sous-arbre et chargé depuis sa propre origine.
- URLs des remotes, figées à la build du shell : `REMOTE_WALLET_URL`, `REMOTE_TRANSACTIONS_URL`.
- Un remote lancé seul sert à travailler la mise en page : la session n'existe qu'à travers le shell.

## Docker

Un `Dockerfile` par app, contexte = dossier de l'app, après `npm run build` :

```yaml
services:
  koba-shell:
    build: ./frontend/apps/koba-shell
    ports: ['4200:8080']
  koba-mfe-wallet:
    build: ./frontend/apps/mfe-wallet
    ports: ['4201:8080']
  koba-mfe-transactions:
    build: ./frontend/apps/mfe-transactions
    ports: ['4202:8080']
```
