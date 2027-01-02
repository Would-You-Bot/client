FROM node:24-slim AS workspace
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
RUN npm install --global pnpm@10.27.0
WORKDIR /repo
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm fetch
COPY . .
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --offline --frozen-lockfile

FROM workspace AS build
RUN pnpm exec turbo run build --filter=@would-you/gateway --filter=@would-you/interactions --env-mode=loose
RUN mkdir -p /canvas && cp -rL node_modules/.pnpm/@napi-rs+canvas@*/node_modules/@napi-rs /canvas/@napi-rs

FROM node:24-slim AS runtime
ENV NODE_ENV=production
ENV MALLOC_ARENA_MAX=2
ENV DISCORD_API_URL=http://nirn-proxy:8080/api
WORKDIR /app
USER node

FROM runtime AS gateway
ENV NODE_OPTIONS="--max-old-space-size=160 --max-semi-space-size=2"
ENV INTERACTIONS_URL=http://interactions:3000
COPY --from=build /repo/apps/gateway/dist ./dist
EXPOSE 3001
HEALTHCHECK --interval=15s --start-period=5m CMD ["bash", "-c", "exec 3<>/dev/tcp/127.0.0.1/3001 && printf 'GET /health HTTP/1.0\\r\\n\\r\\n' >&3 && head -1 <&3 | grep -q 200"]
CMD ["node", "dist/main.mjs"]

FROM runtime AS interactions
ENV NODE_OPTIONS="--max-old-space-size=192 --max-semi-space-size=4"
COPY --from=build /canvas ./node_modules
COPY --from=build /repo/apps/interactions/dist ./dist
EXPOSE 3000
HEALTHCHECK --interval=15s --start-period=1m CMD ["bash", "-c", "exec 3<>/dev/tcp/127.0.0.1/3000 && printf 'GET /health HTTP/1.0\\r\\n\\r\\n' >&3 && head -1 <&3 | grep -q 200"]
CMD ["node", "dist/main.mjs"]

FROM workspace AS website-build
ENV NEXT_TELEMETRY_DISABLED=1
RUN pnpm --filter @would-you/website build

FROM node:24-slim AS website
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV HOSTNAME=0.0.0.0
ENV PORT=2123
WORKDIR /app
USER node
COPY --from=website-build --chown=node:node /repo/apps/website/.next/standalone ./
COPY --from=website-build --chown=node:node /repo/apps/website/.next/static ./apps/website/.next/static
COPY --from=website-build --chown=node:node /repo/apps/website/public ./apps/website/public
EXPOSE 2123
HEALTHCHECK --interval=15s --start-period=30s CMD ["bash", "-c", "exec 3<>/dev/tcp/127.0.0.1/2123 && printf 'GET /robots.txt HTTP/1.0\\r\\n\\r\\n' >&3 && head -1 <&3 | grep -q 200"]
CMD ["node", "apps/website/server.js"]

FROM workspace AS migrate
ENV NODE_ENV=production
CMD ["pnpm", "--silent", "migrate:mongo"]
