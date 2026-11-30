FROM node:24-alpine AS deps

WORKDIR /app

COPY package*.json ./
COPY patches ./patches

RUN npm ci

FROM node:24-alpine AS build

WORKDIR /app

ENV DATABASE_URL="postgresql://postgres:postgres@localhost:5433/anatoquizup_quiz?schema=public"

COPY --from=deps /app/node_modules ./node_modules
COPY . .

RUN npx prisma generate
RUN npm run build

FROM node:24-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production

COPY package*.json ./
COPY patches ./patches
RUN npm ci --omit=dev

COPY --from=build /app/dist ./dist
COPY --from=build /app/prisma ./prisma
COPY --from=build /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=build /app/node_modules/@prisma ./node_modules/@prisma

EXPOSE 3334

CMD ["sh", "-c", "npx prisma migrate deploy && npm run prisma:seed:catalogo:prod && node dist/src/server.js"]

# A separate Debian build avoids copying musl Prisma engines into a glibc runtime.
FROM node:24-bookworm-slim AS production-build
WORKDIR /app
ENV PUPPETEER_SKIP_DOWNLOAD=true
ENV DATABASE_URL=postgresql://postgres:postgres@localhost:5432/postgres?schema=public
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
COPY package*.json ./
COPY patches ./patches
RUN npm ci
COPY . .
RUN ./node_modules/.bin/prisma generate && npm run build

FROM node:24-bookworm-slim AS production
WORKDIR /app
ENV NODE_ENV=production
ENV ANATOQUIZUP_PRODUCTION=true
ENV PUPPETEER_SKIP_DOWNLOAD=true
ENV PUPPETEER_CACHE_DIR=/opt/puppeteer
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates unzip && rm -rf /var/lib/apt/lists/*
COPY package*.json ./
COPY patches ./patches
RUN npm ci --omit=dev \
    && apt-get update \
    && ./node_modules/.bin/puppeteer browsers install chrome --install-deps \
    && rm -rf /var/lib/apt/lists/* \
    && chmod -R a+rX /opt/puppeteer
COPY --from=production-build /app/dist ./dist
COPY --from=production-build /app/prisma ./prisma
COPY --from=production-build /app/src/shared/templates ./src/shared/templates
COPY --from=production-build /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=production-build /app/node_modules/@prisma ./node_modules/@prisma
COPY --from=production-build /app/node_modules/prisma ./node_modules/prisma
USER node
EXPOSE 3334
CMD ["node", "dist/src/server.js"]

FROM runner AS homologation
