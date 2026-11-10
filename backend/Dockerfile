# Build context is the repo root (so the SQL migrations in /database can be copied).
FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production

COPY backend/package*.json ./
RUN npm ci --omit=dev

COPY backend/src ./src
# initDb.js reads migrations from ../../../database relative to src/scripts -> /database
COPY database /database

USER node
EXPOSE 5000
HEALTHCHECK --interval=15s --timeout=3s --start-period=10s --retries=3 \
  CMD wget -qO- http://localhost:5000/api/health || exit 1

# Apply migrations (all CREATE ... IF NOT EXISTS), then start the API
CMD ["sh", "-c", "node src/scripts/initDb.js && node src/server.js"]
