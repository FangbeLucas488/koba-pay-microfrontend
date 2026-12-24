# KobaPay frontend

Nx workspace : `koba-shell` (4200), `mfe-wallet` (4201), `mfe-transactions` (4202), `libs/shared-auth`, `libs/shared-ui`.

```bash
npm ci && npm run setup   # dépendances (racine puis chaque application)
npm start                 # les 3 frontends ; Gateway attendue sur l'URL de apps/koba-shell/public/config.json
npm run lint && npm test && npm run build
```

## Rafraîchissement automatique (bus Mitt)

`libs/shared-auth/src/lib/events/` :

| Événement | Émis quand |
|---|---|
| `transaction:submitted` | le backend accepte une opération (dépôt, retrait, transfert, annulation) |
| `transaction:settled` | l'opération passe à `SUCCESS` ou `FAILED` |
| `transaction:deleted` | un administrateur supprime une transaction |

- `TransactionTracker` suit l'opération `PENDING` jusqu'à son résultat, même si l'utilisateur change de page.
- Un écran s'abonne avec `reloadOnTransactionChange(resource)`.
- Limite : le bus est local à l'onglet. Un transfert reçu depuis un autre appareil apparaît au prochain chargement de l'écran.

## Remote indisponible

`koba-shell` affiche un écran de repli sur les routes du remote arrêté ; le reste fonctionne.
Pour le tester : ne pas lancer `mfe-transactions`, puis ouvrir `/transactions`.

## Docker

```bash
# Depuis frontend/ : compiler avant de construire les images
npm run build
# Puis depuis frontend/, revenir à la racine du dépôt
cd ..
docker compose up -d --build   # http://localhost:4200
```

Les Dockerfiles ne compilent pas l'application : ils copient les répertoires `apps/*/dist` déjà générés.
Les variables `REMOTE_WALLET_URL` et `REMOTE_TRANSACTIONS_URL` sont intégrées au shell pendant le build Nx ;
il faut donc les définir dans l'environnement avant `npm run build` si les URLs par défaut ne conviennent pas.

| Variable | Service | Moment | Défaut |
|---|---|---|---|
| `API_URL` | koba-shell | démarrage | `http://localhost:8000/api/v1` |
| `REMOTE_WALLET_URL`, `REMOTE_TRANSACTIONS_URL` | koba-shell | build Nx local | `http://localhost:4201/`, `:4202/` |
| `SHELL_ORIGIN` | remotes (CORS) | démarrage | `http://localhost:4200` |

## CI

`.github/workflows/frontend-ci.yml` exécute `nx affected -t lint test build` sur chaque Pull Request.
GitHub ne lit que le `.github/` de la racine du dépôt : si ce frontend est un sous-dossier, déplacez-y le
workflow et ajoutez `defaults: { run: { working-directory: frontend } }` au job, en préfixant aussi les
chemins de `cache-dependency-path`.

## Scénario de soutenance

1. Connexion Keycloak depuis le shell (une seule fois).
2. Dépôt : le solde et l'historique passent de « en cours » au résultat sans rechargement.
3. Retrait puis transfert : même vérification.
4. `docker compose stop mfe-transactions`, recharger : le portefeuille marche, `/transactions` affiche le repli.
5. `docker compose start mfe-transactions`, « Réessayer ».
