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

Pour le détail de la connexion, du partage JWT, du refresh et des erreurs `401`/`403`, voir
[`AUTHENTIFICATION_FRONTEND.md`](../AUTHENTIFICATION_FRONTEND.md) à la racine du dépôt.

## Accès direct aux remotes

Ouverts seuls (ports 4201 et 4202), les micro-frontends affichent « Authentification requise » : ils n'ont pas de
session. Les écrans s'utilisent depuis `koba-shell`. Le lien « Se connecter » utilise `shellUrl` du `config.json` du
remote (défaut `http://localhost:4200`).

## Ajouter un micro-frontend

1. Créer l'application avec deux exposés Module Federation : `./Routes` (qui exporte `remoteRoutes`) et/ou
   `./AdminRoutes` (qui exporte `adminRoutes`), et `provideRemoteSession()` dans les `providers` de la route racine.
2. Déclarer son service dans `docker-compose.yaml` (port libre, `SHELL_ORIGIN`).
3. Ajouter son bloc dans `frontend-runtime-config.json` (`name`, `entryGlobalName`, `entry`, `label`, `client`/`admin`).
4. `docker compose up -d`, puis recharger le shell.

Pour le retirer : supprimer son bloc, recharger. Un bloc mal écrit empêche le shell de démarrer (voir la console).
Un remote arrêté, lui, affiche seulement l'écran de repli.

## Configuration et Docker

```bash
# Depuis frontend/ : compiler avant de construire les images
npm run build
# Puis depuis frontend/, revenir à la racine du dépôt
cd ..
docker compose up -d --build   # http://localhost:4200
```

Les Dockerfiles ne compilent pas l'application : ils copient les répertoires `apps/*/dist` déjà générés.
Le shell lit `frontend-runtime-config.json` à la racine du dépôt quand il est lancé par Docker Compose. Compose
monte ce fichier dans le conteneur sous `/config.json`, donc l'URL de l'API et les remotes peuvent changer sans
reconstruire le shell. `apps/koba-shell/public/config.json` reste la configuration de développement local.

| Variable | Service | Moment | Défaut |
|---|---|---|---|
| `SHELL_ORIGIN` | remotes (CORS) | démarrage | `http://localhost:4200` |

Dans `frontend-runtime-config.json`, chaque remote définit son identifiant, l'URL de `remoteEntry.mjs`, les exposés,
les segments d'URL client/admin et ses liens de navigation. Pour ajouter ou retirer un remote déjà déployé, modifiez
cette liste et rechargez le shell. Les URLs doivent être accessibles par le navigateur et pointer vers des remotes
fiables : leur JavaScript s'exécute dans la page du shell. Si le nouveau remote doit lui-même être créé comme un
conteneur géré par ce Docker Compose, il faut aussi déclarer ce service dans le YAML : Compose ne génère pas
dynamiquement des services à partir d'un fichier JSON.

## CI

`.github/workflows/frontend-ci.yml` exécute `nx affected -t lint test build` sur chaque Pull Request, puis
construit uniquement les images Docker des micro-frontends affectés. Les images sont créées sur le runner CI;
elles ne sont pas publiées dans un registre.

## Scénario de soutenance

1. Connexion Keycloak depuis le shell (une seule fois).
2. Dépôt : le solde et l'historique passent de « en cours » au résultat sans rechargement.
3. Retrait puis transfert : même vérification.
4. `docker compose stop mfe-transactions`, recharger : le portefeuille marche, `/transactions` affiche le repli.
5. `docker compose start mfe-transactions`, « Réessayer ».
