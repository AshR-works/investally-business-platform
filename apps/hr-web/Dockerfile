# Image de l'application web de la plateforme RH (Next.js, sortie « standalone »). Contexte de construction : la RACINE du dépôt.
#   docker build -f apps/hr-web/Dockerfile -t investally-rh-web .
# Modelée sur apps/web/Dockerfile. HR_API_URL est lue À LA CONSTRUCTION (les réécritures de Next.js sont figées dans le build).
# En production, l'aiguilleur (Caddy) envoie déjà /api/* vers l'API : la réécriture ne sert que si l'on joint l'application directement.
FROM node:22-alpine AS build
WORKDIR /repo
RUN corepack enable
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY apps/hr-web/package.json apps/hr-web/
COPY packages/ui/package.json packages/ui/
RUN pnpm install --frozen-lockfile --filter @investally/hr-web...
COPY packages/ui packages/ui
COPY apps/hr-web apps/hr-web
ARG HR_API_URL=http://rh-api:3001
ARG COMPTES_API_URL=http://comptes-api:3001
ENV HR_API_URL=$HR_API_URL COMPTES_API_URL=$COMPTES_API_URL NEXT_OUTPUT=standalone NEXT_TELEMETRY_DISABLED=1
RUN pnpm --filter @investally/hr-web build

FROM node:22-alpine AS run
WORKDIR /app
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000 NEXT_TELEMETRY_DISABLED=1
RUN addgroup -S app && adduser -S app -G app
COPY --from=build --chown=app:app /repo/apps/hr-web/.next/standalone ./
COPY --from=build --chown=app:app /repo/apps/hr-web/.next/static ./apps/hr-web/.next/static
COPY --from=build --chown=app:app /repo/apps/hr-web/public ./apps/hr-web/public
USER app
EXPOSE 3000
CMD ["node", "apps/hr-web/server.js"]
