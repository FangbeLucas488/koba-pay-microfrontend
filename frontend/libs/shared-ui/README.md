# shared-ui

Librairie partagée gérée par Nx, livrée en sources. Elle n'a ni dépendances, ni lockfile, ni `node_modules`,
ni fichiers de build : chaque application la compile avec ses propres dépendances.

Depuis la racine : `npx nx test @koba/shared-ui` et `npx nx lint @koba/shared-ui` (outillage de `apps/koba-shell`).
