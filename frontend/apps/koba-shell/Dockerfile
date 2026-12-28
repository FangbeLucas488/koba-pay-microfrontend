# Serve the prebuilt koba-shell assets. Build context: frontend workspace root.
FROM nginxinc/nginx-unprivileged:1.27-alpine
COPY apps/koba-shell/nginx/security-headers.conf /etc/nginx/security-headers.conf
COPY apps/koba-shell/nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY apps/koba-shell/dist /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --retries=3 CMD wget -qO- http://127.0.0.1:8080/healthz || exit 1
