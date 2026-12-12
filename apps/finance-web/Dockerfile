# Image de l'application web de la plateforme Finance (Next.js, sortie « standalone »). Contexte de construction : la RACINE du dépôt.
#   docker build -f apps/finance-web/Dockerfile -t investally-finance-web .
# Modelée sur apps/web/Dockerfile. FINANCE_API_URL est lue À LA CONSTRUCTION (les réécritures de Next.js sont figées dans le build).
# En production, l'aiguilleur (Caddy) envoie déjà /api/* vers l'API : la réécriture ne sert que si l'on joint l'application directement.
FROM node:22-alpine AS build
WORKDIR /repo
RUN corepack enable
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY apps/finance-web/package.json apps/finance-web/
COPY packages/ui/package.json packages/ui/
RUN pnpm install --frozen-lockfile --filter @investally/finance-web...
COPY packages/ui packages/ui
COPY apps/finance-web apps/finance-web
ARG FINANCE_API_URL=http://finance-api:3001
# Serveur Finance : le service des comptes est sur le serveur partagé, joint par la liaison chiffrée (D87) ; adresse fixée à la construction.
ARG COMPTES_API_URL=http://comptes-api:3001
ENV FINANCE_API_URL=$FINANCE_API_URL COMPTES_API_URL=$COMPTES_API_URL NEXT_OUTPUT=standalone NEXT_TELEMETRY_DISABLED=1
RUN pnpm --filter @investally/finance-web build

FROM node:22-alpine AS run
WORKDIR /app
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000 NEXT_TELEMETRY_DISABLED=1
RUN addgroup -S app && adduser -S app -G app
COPY --from=build --chown=app:app /repo/apps/finance-web/.next/standalone ./
COPY --from=build --chown=app:app /repo/apps/finance-web/.next/static ./apps/finance-web/.next/static
COPY --from=build --chown=app:app /repo/apps/finance-web/public ./apps/finance-web/public
USER app
EXPOSE 3000
CMD ["node", "apps/finance-web/server.js"]
