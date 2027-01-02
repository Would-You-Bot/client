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
RUN pnpm exec turbo run build --env-mode=loose
RUN mkdir -p /canvas && cp -rL node_modules/.pnpm/@napi-rs+canvas@*/node_modules/@napi-rs /canvas/@napi-rs

FROM node:24-slim AS runtime
ENV NODE_ENV=production
ENV DISCORD_API_URL=http://nirn-proxy:8080/api
WORKDIR /app
USER node

FROM runtime AS gateway
ENV INTERACTIONS_URL=http://interactions:3000
COPY --from=build /repo/apps/gateway/dist ./dist
EXPOSE 3001
HEALTHCHECK --interval=15s --start-period=5m CMD ["node", "-e", "fetch('http://127.0.0.1:3001/health').then(({ok})=>process.exit(ok?0:1),()=>process.exit(1))"]
CMD ["node", "--enable-source-maps", "dist/main.mjs"]

FROM runtime AS interactions
COPY --from=build /canvas ./node_modules
COPY --from=build /repo/apps/interactions/dist ./dist
EXPOSE 3000
HEALTHCHECK --interval=15s --start-period=1m CMD ["node", "-e", "fetch('http://127.0.0.1:3000/health').then(({ok})=>process.exit(ok?0:1),()=>process.exit(1))"]
CMD ["node", "--enable-source-maps", "dist/main.mjs"]

FROM workspace AS migrate
ENV NODE_ENV=production
CMD ["pnpm", "--silent", "migrate:mongo"]
