FROM node:22-alpine AS dependencies
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile --prod

FROM node:22-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app
RUN addgroup -S app && adduser -S app -G app
COPY --from=dependencies /app/node_modules ./node_modules
COPY --chown=app:app package.json ./
COPY --chown=app:app server ./server
COPY --chown=app:app db ./db
COPY --chown=app:app assets ./assets
COPY --chown=app:app public ./public
COPY --chown=app:app index.html move.html travel.html services.html account.html videos.html personal-route.html ./
USER app
EXPOSE 3000
CMD ["node", "server/index.js"]
