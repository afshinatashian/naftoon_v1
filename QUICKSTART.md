# Naftoon — Quick Start Guide
> Phase 3 complete — Articles & Media CMS live

---

## Prerequisites

| Tool | Version | Download |
|------|---------|----------|
| Node.js | 18+ | https://nodejs.org |
| Docker Desktop *(recommended)* | latest | https://www.docker.com/products/docker-desktop |
| PostgreSQL *(fallback, no Docker)* | 16+ | https://www.postgresql.org/download |
| Git | any | https://git-scm.com |

---

## Method 1 — With Docker (Recommended)

This is the primary setup. All team members and production deployments should use this.

> **Important:** If you have PostgreSQL installed locally, stop it first so Docker can use port 5432.
> - **Windows:** Open Services (`services.msc`) → right-click `postgresql-x64-16` → **Stop**
> - **macOS/Linux:** `sudo systemctl stop postgresql`

```bash
# 1. Clone the repository
git clone <repo-url>
cd naftenon

# 2. Set up environment
cp .env.example .env
# No changes needed for local development

# 3. Open Docker Desktop and wait for it to fully start
#    (look for the whale icon in the system tray to turn green)

# 4. Start database services (PostgreSQL + Redis + pgweb)
docker compose up -d

# 5. Install dependencies
npm install

# 6. Run database migrations and seed
npm run db:migrate
npm run db:seed

# 7. Start all services (each in a separate terminal)
npm run dev:api      # API server  → localhost:3000
npm run dev:web      # Frontend    → localhost:5173
npm run dev:admin    # Admin panel → localhost:5174
```

That's it. Everything is running.

---

## Method 2 — Without Docker (Direct PostgreSQL)

Use this only if you cannot install Docker.

### Step 1 — Install PostgreSQL

Download from: https://www.enterprisedb.com/downloads/postgres-postgresql-downloads
Version: **16 or 17** — **Windows x86-64**

During installation:
- Password: `naftoon_dev_pass`
- Port: `5432` (default)
- Stack Builder: skip

### Step 2 — Create database and user

Run in psql or pgAdmin:

```sql
CREATE USER naftoon_user WITH PASSWORD 'naftoon_dev_pass' CREATEDB;
CREATE DATABASE naftoon OWNER naftoon_user;
GRANT ALL PRIVILEGES ON DATABASE naftoon TO naftoon_user;
GRANT ALL ON SCHEMA public TO naftoon_user;
```

### Step 3 — Set up project

```bash
git clone <repo-url>
cd naftenon
cp .env.example .env
npm install

npm run db:generate
npm run db:migrate
npm run db:seed

npm run dev:api
npm run dev:web
npm run dev:admin
```

---

## Service URLs

| Service | URL | Notes |
|---------|-----|-------|
| Frontend | http://localhost:5173 | Public website |
| Admin Panel | http://localhost:5174 | Requires ADMIN role |
| API | http://localhost:3000 | REST API |
| Health Check | http://localhost:3000/api/v1/health | Server status |
| pgweb *(Docker only)* | http://localhost:5050 | DB management GUI (lightweight) |

---

## Default Accounts

| Role | Email | Password | Access |
|------|-------|----------|--------|
| Super Admin | admin@naftoon.com | Admin@1234 | Full access — users, articles, media |
| Editor | editor@naftoon.com | Admin@1234 | Create/edit own articles, upload media |
| User | user@naftoon.com | User@1234 | Read-only, no exclusive content |

---

## Available Scripts

```bash
# From project root
npm run dev:api          # Start API server
npm run dev:web          # Start frontend
npm run dev:admin        # Start admin panel

npm run db:generate      # Regenerate Prisma client
npm run db:migrate       # Run pending migrations
npm run db:seed          # Seed database with sample data
npm run db:studio        # Open Prisma Studio (DB GUI at localhost:5555)

npm run build:api        # Build API for production
npm run build:web        # Build frontend for production
npm run build:admin      # Build admin panel for production

npm run docker:up        # Start dev Docker services (PostgreSQL + Redis + pgweb)
npm run docker:down      # Stop dev Docker services
npm run docker:logs      # Tail dev Docker logs

npm run docker:prod      # Build & start full production stack
npm run docker:prod:down # Stop production stack
```

---

## Project Structure

```
naftenon/
├── apps/
│   ├── web/                        # React 18 + Vite frontend (port 5173)
│   │   └── src/app/
│   │       ├── components/
│   │       │   ├── pages/          # 9 public pages (Figma) + NewsMediaPage (dynamic)
│   │       │   └── features/
│   │       │       ├── auth/       # ✅ Phase 2 — Login, Register, ProtectedRoute
│   │       │       └── articles/   # ✅ Phase 3 — ArticleCard, ArticleDetail, CategoryFilter
│   │       ├── hooks/
│   │       │   └── useArticles.ts  # ✅ Phase 3 — useArticles, useArticle
│   │       └── services/
│   │           ├── api.ts          # ✅ Phase 2 — Axios + auto token refresh
│   │           └── articles.service.ts  # ✅ Phase 3 — listArticles, getArticleBySlug
│   ├── admin/                      # React Admin panel (port 5174)
│   │   └── src/resources/
│   │       ├── users/              # ✅ Phase 2 — UserList, UserEdit
│   │       ├── articles/           # ✅ Phase 3 — ArticleList, ArticleCreate, ArticleEdit
│   │       └── media/              # ✅ Phase 3 — MediaList, MediaEdit
│   └── api/                        # Express.js + TypeScript API (port 3000)
│       ├── src/modules/
│       │   ├── auth/               # ✅ Phase 2
│       │   ├── users/              # ✅ Phase 2
│       │   ├── articles/           # ✅ Phase 3
│       │   └── media/              # ✅ Phase 3
│       ├── src/middleware/
│       │   └── upload.middleware.ts  # ✅ Phase 3 — Multer file upload
│       └── prisma/                 # Schema, migrations, seed
├── packages/
│   └── shared/                     # Shared TypeScript types & constants
├── .env                            # Environment variables (copy from .env.example)
├── .env.example                    # Template with all variables documented
├── .dockerignore                   # Docker build ignore file
├── docker-compose.yml              # Dev: PostgreSQL + Redis + pgweb
├── docker-compose.prod.yml         # Production: full stack in Docker
├── nginx/nginx.conf                # Nginx reverse proxy (production)
├── QUICKSTART.md                   # This file
└── ARCHITECTURE.md                 # Full architecture & implementation plan
```

---

## What's Live (Phase 1–3)

| Feature | Where to find it |
|---------|-----------------|
| Public website | http://localhost:5173 |
| News & Media (dynamic articles) | http://localhost:5173/news-media |
| Article detail page | http://localhost:5173/news/global-oil-market-outlook-2026 |
| Login / Register | http://localhost:5173/login |
| Admin panel | http://localhost:5174 (use admin@naftoon.com / Admin@1234) |
| Articles admin | http://localhost:5174 → Articles menu |
| Media library admin | http://localhost:5174 → Media menu |
| Users admin | http://localhost:5174 → Users menu |
| API health | http://localhost:3000/api/v1/health |
| Articles API | http://localhost:3000/api/v1/articles |
| RSS feed | http://localhost:3000/api/v1/articles/rss |
| DB GUI (pgweb) | http://localhost:5050 (Docker must be running) |

---

## Key Environment Variables

`.env` in the project root:

```env
# Database
DATABASE_URL=postgresql://naftoon_user:naftoon_dev_pass@localhost:5432/naftoon

# JWT — change these in production!
JWT_SECRET=change-this-to-a-random-32-char-string
REFRESH_TOKEN_SECRET=change-this-to-another-random-32-char-string
JWT_EXPIRES_IN=15m
REFRESH_TOKEN_EXPIRES_IN=7d

# App
FRONTEND_URL=http://localhost:5173
ADMIN_URL=http://localhost:5174
PORT=3000
```

> In production, `JWT_SECRET` and `REFRESH_TOKEN_SECRET` must be strong random strings (32+ characters).

---

## Method 3 — Full Production Docker Build

Use this to build and run **everything** in Docker (for deployment to a server).

```bash
# 1. Copy and fill in production environment
cp .env.example .env.production
# Edit .env.production with real secrets, domain, SMTP, etc.

# 2. Build all images and start the full stack
docker compose -f docker-compose.prod.yml up -d --build

# 3. Check all containers are running
docker compose -f docker-compose.prod.yml ps
```

**Services started by production compose:**
| Container | Role | Internal Port |
|-----------|------|--------------|
| naftoon-nginx-prod | Reverse proxy | 80, 443 |
| naftoon-api-prod | Node.js API | 3000 (internal) |
| naftoon-web-prod | Frontend (Nginx) | 80 (internal) |
| naftoon-admin-prod | Admin (Nginx) | 80 (internal) |
| naftoon-db-prod | PostgreSQL 16 | 5432 (internal) |
| naftoon-redis-prod | Redis 7 | 6379 (internal) |

> **Note:** In production, only port 80 (and 443 for SSL) is exposed to the outside.
> Database and Redis are on the internal Docker network only.

---

## Troubleshooting

**Port already in use (EADDRINUSE):**
```bash
npx kill-port 3000
```

**Prisma client out of sync:**
```bash
npm run db:generate
```

**Reset database completely:**
```bash
cd apps/api && npx prisma migrate reset && cd ../.. && npm run db:seed
```

**Docker services not starting:**
```bash
docker compose down -v   # stop and remove volumes
docker compose up -d     # fresh start
```

**Port 5432 already in use (local PostgreSQL conflict):**
- Windows: Open `services.msc` → stop `postgresql-x64-16`
- Or from PowerShell (as admin): `Stop-Service postgresql-x64-16`
- Then retry `docker compose up -d`

**Docker Desktop not running:**
- Open Docker Desktop app and wait for the whale icon in the taskbar to turn stable (not animating)
- Then retry `docker compose up -d`
