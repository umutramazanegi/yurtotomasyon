# Production Dockerfile - Express + React Vite + SQLite (better-sqlite3)
FROM node:22-alpine AS builder

WORKDIR /app

# Native build toolchain for better-sqlite3
RUN apk add --no-cache python3 make g++

COPY package*.json ./
RUN npm install

COPY . .
RUN npm run build

# Runner stage
FROM node:22-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV DATA_DIR=/app/data

# ttf-dejavu: Turkish characters in generated PDF documents
RUN apk add --no-cache ttf-dejavu

COPY package*.json ./
RUN apk add --no-cache --virtual .build-deps python3 make g++ \
    && npm install --omit=dev \
    && npm cache clean --force \
    && apk del .build-deps

COPY --from=builder /app/dist ./dist

RUN mkdir -p /app/data

EXPOSE 3000

CMD ["npm", "start"]
