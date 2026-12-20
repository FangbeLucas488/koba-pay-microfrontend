# syntax=docker/dockerfile:1
#
# One image per micro front-end, all served by Nginx (unprivileged, port 8080).
# The apps are NOT built here: build first on the host (`npm run build`), the images only copy `dist/apps/*`.
#
#   npm run build
#   docker build --target shell        -t koba-pay-shell .
#   docker build --target wallet       -t koba-pay-mfe-wallet .
#   docker build --target transactions -t koba-pay-mfe-transactions .
#
# The URLs of the remotes (as seen by the BROWSER) are baked into the shell bundle at build time:
#   REMOTE_WALLET_URL=https://wallet.example.com/ REMOTE_TRANSACTIONS_URL=https://tx.example.com/ npm run build

# ---------------------------------------------------------------- shell
FROM nginxinc/nginx-unprivileged:1.27-alpine AS shell
COPY docker/nginx/security-headers.conf /etc/nginx/security-headers.conf
COPY docker/nginx/shell.conf.template /etc/nginx/templates/default.conf.template
COPY dist/apps/koba-shell /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --retries=3 CMD wget -qO- http://127.0.0.1:8080/healthz || exit 1

# ---------------------------------------------------------------- mfe-wallet
FROM nginxinc/nginx-unprivileged:1.27-alpine AS wallet
ENV SHELL_ORIGIN=http://localhost:4200
COPY docker/nginx/security-headers.conf /etc/nginx/security-headers.conf
COPY docker/nginx/remote.conf.template /etc/nginx/templates/default.conf.template
COPY dist/apps/mfe-wallet /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --retries=3 CMD wget -qO- http://127.0.0.1:8080/healthz || exit 1

# ---------------------------------------------------------------- mfe-transactions
FROM nginxinc/nginx-unprivileged:1.27-alpine AS transactions
ENV SHELL_ORIGIN=http://localhost:4200
COPY docker/nginx/security-headers.conf /etc/nginx/security-headers.conf
COPY docker/nginx/remote.conf.template /etc/nginx/templates/default.conf.template
COPY dist/apps/mfe-transactions /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --retries=3 CMD wget -qO- http://127.0.0.1:8080/healthz || exit 1
