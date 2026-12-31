# Build from the repository root: docker build -f apps/api/Dockerfile -t ezitutor-api .
FROM node:22-slim AS build
RUN corepack enable
WORKDIR /repo
COPY . .
RUN pnpm install --frozen-lockfile --filter "@ezitutor/api..." --filter ezitutor
RUN pnpm exec turbo run build --filter=@ezitutor/api
RUN pnpm --filter @ezitutor/api deploy --legacy --prod /out

FROM node:22-slim
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /out .
USER node
EXPOSE 4000
CMD ["node", "dist/main.js"]
