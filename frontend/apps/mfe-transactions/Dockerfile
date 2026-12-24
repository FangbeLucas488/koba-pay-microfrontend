# Serve the prebuilt mfe-transactions assets. Build context: frontend workspace root.
FROM nginxinc/nginx-unprivileged:1.27-alpine
# Origin allowed to download this remote (CORS).
ENV SHELL_ORIGIN=http://localhost:4200
COPY apps/mfe-transactions/nginx/security-headers.conf /etc/nginx/security-headers.conf
COPY apps/mfe-transactions/nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY apps/mfe-transactions/dist /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --retries=3 CMD wget -qO- http://127.0.0.1:8080/healthz || exit 1
