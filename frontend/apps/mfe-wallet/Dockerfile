# Build first (`npm run build`), the image only serves `dist/`. Context: this folder.
FROM nginxinc/nginx-unprivileged:1.27-alpine
ENV SHELL_ORIGIN=http://localhost:4200
COPY nginx/security-headers.conf /etc/nginx/security-headers.conf
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY dist /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --retries=3 CMD wget -qO- http://127.0.0.1:8080/healthz || exit 1
