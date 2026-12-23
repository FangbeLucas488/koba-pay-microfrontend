# shared-auth

Librairie partagée gérée par Nx, livrée en sources. Elle n'a ni dépendances, ni lockfile, ni `node_modules`,
ni fichiers de build : chaque application la compile avec ses propres dépendances.

Depuis la racine : `npx nx test @koba/shared-auth` et `npx nx lint @koba/shared-auth` (outillage de `apps/koba-shell`).
