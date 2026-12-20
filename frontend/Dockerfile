# Interim image (week 1): serves the three prebuilt bundles. Run `npm run build` first.
# Proper containerisation of the shell and the remotes is part of week 3.
FROM node:24-alpine
WORKDIR /app

RUN npm install -g serve

COPY dist/apps ./apps

USER node
EXPOSE 4200 4201 4202

# The shell needs the SPA fallback (-s); the remotes are plain static folders fetched cross-origin (--cors).
CMD ["sh", "-c", "serve --cors apps/mfe-wallet -l 4201 & serve --cors apps/mfe-transactions -l 4202 & exec serve -s apps/koba-shell -l 4200"]
