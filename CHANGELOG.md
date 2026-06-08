# Changelog

All notable changes to the Naftoon project will be documented in this file.

## [Unreleased]

### Phase 1: Foundation & Monorepo Setup — COMPLETE

#### Added
- **Monorepo structure** with npm workspaces (`apps/web`, `apps/api`, `apps/admin`, `packages/shared`)
- **Root configuration**: package.json (workspaces), tsconfig.base.json, .gitignore, .editorconfig, .env.example
- **Docker Compose**: PostgreSQL 16, Redis 7, pgAdmin 4
- **Backend skeleton** (`apps/api/`):
  - Express.js + TypeScript setup
  - Zod-validated environment configuration
  - Prisma ORM with PostgreSQL
  - node-cache abstraction (upgradeable to Redis)
  - Winston logger (console + file transports)
  - Global error handler with AppError class
  - Zod validation middleware
  - Rate limiting middleware (general, auth, inquiry, admin)
  - Health check endpoint: `GET /api/v1/health`
  - HTML sanitization utility (DOMPurify)
  - Email service (Nodemailer)
  - Slug generation utility
  - Pagination helper
- **Database schema** (Prisma) — 18 models:
  - User, Subscription, Payment
  - Article, Product, Service, CaseStudy
  - PriceData, PriceSource
  - Inquiry, MediaAsset, Page
  - TeamMember, Testimonial, FAQ, OfficeLocation
  - SiteSetting, AuditLog
- **Shared package** (`packages/shared/`):
  - TypeScript types for all entities
  - Constants: roles, categories, subscription plans, currencies
- **Frontend API layer** (`apps/web/`):
  - Axios instance with JWT interceptors and auto-refresh
  - Zustand auth store (login, register, logout, refresh)
  - Zustand UI store
- **Seed data**: sample users, products, services, articles, pricing data, FAQ, team, locations, testimonials
- **Architecture documentation**: ARCHITECTURE.md with full technical specs

#### Changed
- Migrated frontend from `freelance--main/` to `apps/web/` monorepo structure
- Updated package.json: `@figma/my-make-file` → `@naftoon/web`
- Added TypeScript types support to web package

---

## Previous
- Frontend built from Figma Make (9 pages, React 18 + Vite + TailwindCSS v4 + shadcn/ui)
