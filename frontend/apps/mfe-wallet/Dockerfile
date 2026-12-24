# Serve the prebuilt mfe-wallet assets. Build context: frontend workspace root.
FROM nginxinc/nginx-unprivileged:1.27-alpine
# Origin allowed to download this remote (CORS).
ENV SHELL_ORIGIN=http://localhost:4200
COPY apps/mfe-wallet/nginx/security-headers.conf /etc/nginx/security-headers.conf
COPY apps/mfe-wallet/nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY apps/mfe-wallet/dist /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --retries=3 CMD wget -qO- http://127.0.0.1:8080/healthz || exit 1
