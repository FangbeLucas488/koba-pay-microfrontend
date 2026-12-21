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

## Connexion partagée

- Login par **formulaires personnalisés** du shell : `POST /identity-service/token` via la gateway (grant `password`
  du client public `kobapay-web`, déjà activé dans le realm : aucune modification de `kobapay-realm.json`).
- `AuthService` (`@koba/shared-auth`, **singleton** Module Federation) garde la session ; shell et remotes lisent
  le même token. `provideKobaAuth()` ajoute `Authorization: Bearer <jwt>` à chaque appel gateway, refresh
  automatique sur 401 (verrou inter-onglets), session restaurée au rechargement.
- Inscription : formulaire du shell -> `POST /user-wallet-service/auth/register`, puis connexion automatique.

## Responsive

Mobile first, breakpoints Tailwind par défaut (testés à 360, 768 et 1280 px, aucun scroll horizontal de page).

- **Navigation** : `ResponsiveSidebar` (`@koba/shared-ui`, utilisée par les deux layouts). Dès `lg` (1024 px) : sidebar fixe.
  En dessous : barre du haut + tiroir (fermé par Échap, clic extérieur ou navigation).
- **Tableaux** : classe `table-stack` + `data-label` sur chaque `<td>` ; sous 768 px chaque ligne devient une carte
  (CSS dans `koba-theme.css`). Au-dessus, le tableau défile horizontalement dans sa carte si besoin.
- **Pages d'authentification** : panneau de marque compact sur mobile ; marges et paddings réduits (`p-4 sm:p-6 lg:p-10`).
- Dev avec rechargement des remotes : `nx serve koba-shell --devRemotes=mfe-wallet,mfe-transactions`
  (les remotes envoient `Access-Control-Allow-Origin`).

## Docker + Nginx

Le `Dockerfile` produit **une image Nginx par micro front-end** à partir de la build déjà faite (`dist/apps/*`, pas de rebuild dans Docker) (`nginx-unprivileged`, port 8080) :

| Cible | Image | Port hôte | Rôle |
|---|---|---|---|
| `shell` | `koba-pay-shell` | 4200 | SPA, fallback `index.html` pour les deep links |
| `wallet` | `koba-pay-mfe-wallet` | 4201 | fichiers statiques du remote, CORS limité au shell |
| `transactions` | `koba-pay-mfe-transactions` | 4202 | idem |

```bash
npm run build                                 # dans frontend/ : obligatoire avant Docker
docker compose up -d --build koba-shell      # à la racine du dépôt (démarre aussi les deux remotes)
```

- Config Nginx dans `docker/nginx/` : gzip, cache 1 an (`immutable`) sur les fichiers hashés, `no-cache` sur
  `index.html`, `config.json`, `remoteEntry.mjs` et `mf-manifest.json`, MIME JavaScript pour `.mjs`, `/healthz`.
- Remotes : `Access-Control-Allow-Origin` = variable `SHELL_ORIGIN` (défaut `http://localhost:4200`), jamais `*`.
- URLs des remotes vues **par le navigateur**, figées à la build du shell : variables `REMOTE_WALLET_URL` /
  `REMOTE_TRANSACTIONS_URL` au moment du `npm run build` (défaut : `localhost:4201/4202`).
- `config.json` (URL de la gateway) n'est pas mis en cache : montez votre propre fichier sur
  `/usr/share/nginx/html/config.json` pour changer d'environnement sans rebuild.
- Hors Docker, ces configs ont été testées avec un Nginx local sur la build de production (headers, cache, CORS,
  fallback SPA, parcours client et admin complet). Les images elles-mêmes n'ont pas pu être construites dans
  l'environnement de développement (pas de démon Docker).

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
