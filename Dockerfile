FROM node:22-alpine AS dependencies
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile --prod

FROM node:22-alpine AS builder
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY tsconfig.json tsconfig.server.json vite.config.ts ./
COPY frontend ./frontend
COPY server/typed ./server/typed
COPY test-react ./test-react
COPY test/helpers ./test/helpers
COPY scripts/build-frontend.ts ./scripts/build-frontend.ts
COPY scripts/map-catalog.ts ./scripts/map-catalog.ts
COPY scripts/travel-page.ts ./scripts/travel-page.ts
COPY scripts/travel-initial.ts ./scripts/travel-initial.ts
COPY scripts/visitor-compat.ts ./scripts/visitor-compat.ts
COPY scripts/route-budget-compat.ts ./scripts/route-budget-compat.ts
COPY scripts/route-models-compat.ts ./scripts/route-models-compat.ts
COPY scripts/preferences-compat.ts ./scripts/preferences-compat.ts
COPY scripts/document-chrome-compat.ts ./scripts/document-chrome-compat.ts
COPY scripts/language-bootstrap.ts ./scripts/language-bootstrap.ts
COPY scripts/saved-journey-document.ts ./scripts/saved-journey-document.ts
COPY scripts/frontend-budget.js scripts/frontend-budget.d.ts ./scripts/
COPY scripts/account-arrival-compat.ts ./scripts/account-arrival-compat.ts
COPY scripts/site-access-page.ts ./scripts/site-access-page.ts
COPY scripts/move-page.ts ./scripts/move-page.ts
COPY server/site-access-page.js ./server/site-access-page.js
COPY travel.html ./travel.html
COPY move.html ./move.html
COPY account.html ./account.html
COPY personal-route.html ./personal-route.html
COPY assets/js ./assets/js
COPY assets/css ./assets/css
COPY server/owner-map/assets ./server/owner-map/assets
RUN pnpm build

FROM node:22-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app
RUN addgroup -S app && adduser -S app -G app
COPY --from=dependencies /app/node_modules ./node_modules
COPY --from=builder --chown=app:app /app/dist ./dist
COPY --chown=app:app package.json ./
COPY --chown=app:app server ./server
COPY --chown=app:app db ./db
COPY --chown=app:app assets ./assets
COPY --chown=app:app public ./public
COPY --chown=app:app index.html move.html travel.html services.html account.html videos.html personal-route.html guide.html ./
USER app
EXPOSE 3000
CMD ["node", "server/index.js"]
