# Build from the repository root. The public addresses are fixed at build time:
# docker build -f apps/web/Dockerfile -t ezitutor-web \
#   --build-arg NEXT_PUBLIC_API_URL=https://api.example.com/api/v1 \
#   --build-arg NEXT_PUBLIC_SITE_URL=https://www.example.com .
FROM node:22-slim AS build
RUN corepack enable
WORKDIR /repo
ARG NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_SITE_URL
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL
ENV NEXT_STANDALONE=1 NEXT_TELEMETRY_DISABLED=1 TURBO_TELEMETRY_DISABLED=1
COPY . .
RUN test -n "$NEXT_PUBLIC_API_URL" && test -n "$NEXT_PUBLIC_SITE_URL"
RUN pnpm install --frozen-lockfile --filter "@ezitutor/web..." --filter ezitutor
RUN pnpm exec turbo run build --filter=@ezitutor/web

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0
COPY --from=build /repo/apps/web/.next/standalone .
COPY --from=build /repo/apps/web/.next/static apps/web/.next/static
USER node
EXPOSE 3000
CMD ["node", "apps/web/server.js"]
