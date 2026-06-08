# ============================================================
# Naftoon Admin Panel — Production Dockerfile
# Build context: repo root
# docker build -f apps/admin/Dockerfile -t naftoon-admin .
# ============================================================

# ─── Stage 1: Build ─────────────────────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/admin/package.json ./apps/admin/

RUN npm ci --ignore-scripts

COPY packages/shared/ ./packages/shared/
COPY apps/admin/ ./apps/admin/
COPY tsconfig.base.json ./

RUN npm run build:admin

# ─── Stage 2: Serve with Nginx ──────────────────────────────
FROM nginx:alpine AS production

COPY --from=builder /app/apps/admin/dist /usr/share/nginx/html
COPY apps/admin/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
