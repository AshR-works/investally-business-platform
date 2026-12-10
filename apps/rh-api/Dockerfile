# Image de l'API RH (D82, CPT-2) : annuaire, organigramme, absences et congés, présences. Ne détient que la clé PUBLIQUE des jetons.
FROM node:22-alpine AS build
WORKDIR /repo
RUN corepack enable
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY apps/rh-api/package.json apps/rh-api/
COPY packages/noyau/package.json packages/noyau/
COPY packages/acces/package.json packages/acces/
COPY packages/audit/package.json packages/audit/
RUN pnpm install --frozen-lockfile --filter @investally/rh-api...
COPY packages/noyau packages/noyau
COPY packages/acces packages/acces
COPY packages/audit packages/audit
COPY apps/rh-api apps/rh-api
RUN pnpm build:packages && pnpm --filter @investally/rh-api prisma:generate && pnpm --filter @investally/rh-api build

FROM node:22-alpine AS run
WORKDIR /repo/apps/rh-api
# API_HOST=0.0.0.0 : écoute sur les réseaux internes de la composition (aiguilleur, échanges) ; aucun port publié sur la machine.
ENV NODE_ENV=production API_HOST=0.0.0.0
RUN addgroup -S app && adduser -S app -G app
COPY --from=build --chown=app:app /repo /repo
USER app
EXPOSE 3001
CMD ["node", "dist/src/main.js"]
