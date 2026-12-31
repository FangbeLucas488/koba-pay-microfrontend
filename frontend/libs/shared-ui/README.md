# shared-ui

Librairie partagée gérée par Nx et livrée aux applications en sources. Son build Nx compile l'API Angular
et génère les fichiers JavaScript et les déclarations TypeScript dans `dist/`.

Depuis la racine : `npx nx build @koba/shared-ui`, `npx nx test @koba/shared-ui` et
`npx nx lint @koba/shared-ui` (outillage de `apps/koba-shell`).
