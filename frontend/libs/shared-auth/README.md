# shared-auth

Librairie partagée gérée par Nx et livrée aux applications en sources. Son build Nx compile l'API Angular
et génère les fichiers JavaScript et les déclarations TypeScript dans `dist/`.

Depuis la racine : `npx nx build @koba/shared-auth`, `npx nx test @koba/shared-auth` et
`npx nx lint @koba/shared-auth` (outillage de `apps/koba-shell`).
