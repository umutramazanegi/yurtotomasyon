# Production Dockerfile - Express + React Vite + SQLite (better-sqlite3)
FROM node:22-alpine AS builder

WORKDIR /app

# Native build toolchain for better-sqlite3
RUN apk add --no-cache python3 make g++

COPY package*.json ./
RUN npm install --no-audit --no-fund

COPY . .
RUN npm run build

# Runner stage: reuse the already-installed node_modules (no second npm install)
FROM node:22-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV DATA_DIR=/app/data

# ttf-dejavu: Turkish characters in generated PDF documents
RUN apk add --no-cache ttf-dejavu

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/package.json ./package.json

RUN mkdir -p /app/data

EXPOSE 3000

CMD ["node", "dist/server.cjs"]
