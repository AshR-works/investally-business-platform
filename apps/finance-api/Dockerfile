# Image de l'API Finance (ADR-0024, D100) : squelette R1a-1 (identité, audit, santé). Ne détient que la clé PUBLIQUE des jetons.
# Elle tourne sur le serveur dédié à la Finance (deploy/plateformes/serveur-finance), jamais sur le serveur partagé (D87).
FROM node:22-alpine AS build
WORKDIR /repo
RUN corepack enable
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY apps/finance-api/package.json apps/finance-api/
COPY packages/noyau/package.json packages/noyau/
COPY packages/acces/package.json packages/acces/
COPY packages/audit/package.json packages/audit/
RUN pnpm install --frozen-lockfile --filter @investally/finance-api...
COPY packages/noyau packages/noyau
COPY packages/acces packages/acces
COPY packages/audit packages/audit
COPY apps/finance-api apps/finance-api
RUN pnpm build:packages && pnpm --filter @investally/finance-api prisma:generate && pnpm --filter @investally/finance-api build

FROM node:22-alpine AS run
WORKDIR /repo/apps/finance-api
# API_HOST=0.0.0.0 : écoute sur les réseaux internes de la composition (aiguilleur, échanges) ; aucun port publié sur la machine.
ENV NODE_ENV=production API_HOST=0.0.0.0
RUN addgroup -S app && adduser -S app -G app
COPY --from=build --chown=app:app /repo /repo
USER app
EXPOSE 3001
CMD ["node", "dist/src/main.js"]
