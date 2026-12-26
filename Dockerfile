# Stage 1: Build PWA frontend
FROM node:20-alpine AS client-builder
WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

# Stage 2: Production Node + SQLite server
FROM node:20-alpine AS runner
RUN apk add --no-cache python3 make g++
WORKDIR /app

COPY server/package*.json ./server/
RUN cd server && npm ci --omit=dev

COPY server/src ./server/src
COPY data/exercises.json ./data/exercises.json
COPY data/default-routines.json ./data/default-routines.json
COPY --from=client-builder /app/client/dist ./client/dist

ENV NODE_ENV=production
ENV PORT=3001
ENV DATA_DIR=/data
ENV CLIENT_DIST=/app/client/dist

VOLUME ["/data"]
EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3001/api/health || exit 1

CMD ["node", "server/src/index.js"]
