# KobaPay — Front-end micro-frontends (Semaine 1)

Architecture micro front-end **Angular 22 + Module Federation (Webpack) + Nx 23 + Tailwind CSS 4**.

| Projet                                   | Type   | Port | Rôle                                                                                                  |
| ---------------------------------------- | ------ | ---- | ----------------------------------------------------------------------------------------------------- |
| `apps/koba-shell`                        | host   | 4200 | Login / inscription, layouts client et admin, routing, dashboard admin, session unique                |
| `apps/mfe-wallet`                        | remote | 4201 | Domaine User Wallet : portefeuille, dépôt/retrait, transfert, admin utilisateurs et portefeuilles     |
| `apps/mfe-transactions`                  | remote | 4202 | Domaine Transaction : historique client, admin transactions, inversion de transfert                   |
| `libs/shared-auth` (`@koba/shared-auth`) | lib    | –    | Session (Signals), intercepteurs (URL gateway + `Authorization: Bearer`), guards, config, modèles API |
| `libs/shared-ui` (`@koba/shared-ui`)     | lib    | –    | Composants UI, pipes, helpers d'affichage, toasts, thème Tailwind                                     |

## Démarrage

```bash
npm install            # .npmrc active legacy-peer-deps
npm start              # nx serve koba-shell : lance le shell (4200) et les deux remotes (4201, 4202)
npm test               # 166 tests (vitest) sur les 5 projets
npm run lint           # inclut les règles de découplage
npm run build          # dist/apps/{koba-shell,mfe-wallet,mfe-transactions}
```

Le backend (gateway `:8000`, Keycloak) se lance avec le `docker-compose.yaml` à la racine du dépôt.
`public/config.json` de chaque app contient l'URL de la gateway.

## Connexion partagée (Keycloak via la gateway)

- Le formulaire de login vit dans **koba-shell** ; il appelle la gateway qui s'adosse à Keycloak.
- L'état de session (Signals, persistance `localStorage`, refresh) vit dans **`@koba/shared-auth`**, déclarée
  **singleton** dans Module Federation : shell et remotes lisent la même instance.
- `provideKobaAuth()` enregistre l'intercepteur qui ajoute `Authorization: Bearer <jwt>` à chaque appel
  gateway, y compris ceux des remotes (ils s'exécutent dans l'injecteur du shell).

## URLs (inchangées par rapport au monolithe)

| URL                                                                         | Remote                             |
| --------------------------------------------------------------------------- | ---------------------------------- |
| `/wallet`, `/operation`, `/transfer`                                        | mfe-wallet (`./Routes`)            |
| `/transactions`                                                             | mfe-transactions (`./Routes`)      |
| `/admin/users`, `/admin/users/new`, `/admin/users/:id`, `/admin/wallets`    | mfe-wallet (`./AdminRoutes`)       |
| `/admin/transactions`, `/admin/transactions/new`, `/admin/transactions/:id` | mfe-transactions (`./AdminRoutes`) |

Le shell associe chaque préfixe à son remote avec `remoteOwns(...)` (`apps/koba-shell/src/app/routing`) :
un remote n'est téléchargé que lorsqu'une de ses URLs est visitée.

## Règles de découplage (`eslint.config.mjs`)

- `scope:wallet` et `scope:transactions` ne peuvent dépendre que de `scope:shared` : **aucun import entre remotes,
  ni vers le shell**.
- `scope:shared` (les libs) ne dépend d'aucune application.
- Le shell atteint les remotes uniquement à l'exécution (`import('mfe-wallet/Routes')`).

## Points d'attention Module Federation

- Singletons déclarés dans `module-federation.shared.ts` (Angular, RxJS, `@koba/shared-*`).
- `libs/shared-auth/src/lib/auth/shared-runtime.ts` ancre `@angular/core/rxjs-interop` dans le scope partagé du
  shell : sans cela chaque remote embarque sa propre copie et `toObservable()` lève `NG0203`.
- Tailwind génère un seul CSS, celui du shell ; son `styles.css` déclare `@source` vers les remotes et les libs.
- Les URLs de prod des remotes valent `http://localhost:4201/4202` par défaut (`webpack.prod.config.ts`) ;
  à surcharger pour le déploiement (semaine 3).

## Hors périmètre de la semaine 1

Bus d'événements inter-MFE (rafraîchissement du solde après un dépôt), composant de repli si un remote est
indisponible, tests e2e, CI/CD et conteneurisation finale : semaines 2 et 3.
