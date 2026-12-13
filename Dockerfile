# Stage 1: Build Frontend SPA
FROM node:24-slim AS frontend-builder
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci --legacy-peer-deps --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

# Stage 2: Build Backend API
FROM node:24-slim AS backend-builder
WORKDIR /app/backend
COPY backend/package*.json ./
RUN npm ci --no-audit --no-fund
COPY backend/ ./
RUN npm run build

# Stage 3: Production Runtime
FROM node:24-slim AS runner
WORKDIR /app/backend
ENV NODE_ENV=production
ENV PORT=4000
ENV DB_PATH=/data/ticketvault.db

COPY backend/package*.json ./
RUN npm ci --omit=dev --no-audit --no-fund

COPY --from=backend-builder /app/backend/dist ./dist
COPY --from=frontend-builder /app/frontend/dist ../frontend/dist

RUN mkdir -p /data
EXPOSE 4000

CMD ["sh", "-c", "node dist/db/seed.js && node dist/server.js"]
