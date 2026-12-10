# Image de l'application web Administration (Next.js, sortie « standalone »). Contexte de construction : la RACINE du dépôt.
#   docker build -f apps/admin-web/Dockerfile -t investally-administration-web .
# Modelée sur l'image de l'application RH. COMPTES_API_URL est lue À LA CONSTRUCTION (les réécritures de Next.js sont figées dans le build).
# En production, l'aiguilleur (Caddy) envoie déjà /api/* vers le service des comptes : la réécriture ne sert que si l'on joint l'application directement.
FROM node:22-alpine AS build
WORKDIR /repo
RUN corepack enable
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY apps/admin-web/package.json apps/admin-web/
COPY packages/ui/package.json packages/ui/
RUN pnpm install --frozen-lockfile --filter @investally/admin-web...
COPY packages/ui packages/ui
COPY apps/admin-web apps/admin-web
ARG COMPTES_API_URL=http://comptes-api:3001
ENV COMPTES_API_URL=$COMPTES_API_URL NEXT_OUTPUT=standalone NEXT_TELEMETRY_DISABLED=1
RUN pnpm --filter @investally/admin-web build

FROM node:22-alpine AS run
WORKDIR /app
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000 NEXT_TELEMETRY_DISABLED=1
RUN addgroup -S app && adduser -S app -G app
COPY --from=build --chown=app:app /repo/apps/admin-web/.next/standalone ./
COPY --from=build --chown=app:app /repo/apps/admin-web/.next/static ./apps/admin-web/.next/static
COPY --from=build --chown=app:app /repo/apps/admin-web/public ./apps/admin-web/public
USER app
EXPOSE 3000
CMD ["node", "apps/admin-web/server.js"]
