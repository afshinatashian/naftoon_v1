# Naftoon — Full-Stack Architecture & Implementation Plan (v2)

> Corporate website for oil & petrochemical industry
> Last updated: 2026-04-24 | Phase 9 complete

---

## 0. Quick Start

> Full guide: [QUICKSTART.md](./QUICKSTART.md)

```bash
# With Docker (recommended for team & production)
docker compose up -d
npm install && npm run db:migrate && npm run db:seed

# Without Docker (direct PostgreSQL install)
# See QUICKSTART.md for database setup
npm install && npm run db:generate && npm run db:migrate && npm run db:seed

# Start services
npm run dev:api    # API → localhost:3000
npm run dev:web    # Frontend → localhost:5173
npm run dev:admin  # Admin Panel → localhost:5174
```

**Default accounts:** `admin@naftoon.com / Admin@1234` | `user@naftoon.com / User@1234`

---

## 1. Project Status (Current State)

**Phase 1 ✅ — Foundation & Monorepo:** Complete. Monorepo with `apps/web`, `apps/api`, `packages/shared`.
**Phase 2 ✅ — Auth & User Management:** Complete. JWT, RBAC, email verification, admin panel, Docker Compose (pgweb for DB GUI).
**Phase 3 ✅ — Articles & Media:** Complete. Articles & Media CMS with admin panel, frontend news pages, RSS feed.
**Phase 4 ✅ — Products, Services & Company Data:** Complete. Product & service catalogs with CMS, advanced filtering, company info (FAQ, Team, Locations), client testimonials.
**Phase 5 ✅ — Pricing Dashboard:** Complete. Real-time pricing with charts, SSE updates, Redis cache, subscriber gating.
**Phase 6 ✅ — Subscriptions & Payments:** Complete. Mock payment gateway, subscription lifecycle, user dashboard, admin management.
**Phase 7 ✅ — Sales, Inquiries & Contact:** Complete. Inquiry submission form, admin management, email notifications, contact page with office locations & FAQ.
**Phase 8 ✅ — Admin Analytics Dashboard & Invoice System:** Complete. Real-time analytics dashboard, monthly revenue charts, subscription/inquiry breakdowns, printable invoices.
**Phase 9 ✅ — Polish, Testing & Optimization:** Complete. Error boundary, 404 page, SEO (meta tags + sitemap), responsive Figma scaler, Sonner toasts, loading skeletons, Swagger API docs, Vitest test suite.
**Phase 10 ⏳ — Deployment & Go-Live**

**Active Services:**
| Service | URL | Status |
|---------|-----|--------|
| Frontend | http://localhost:5173 | ✅ Running |
| Admin Panel | http://localhost:5174 | ✅ Running |
| API | http://localhost:3000 | ✅ Running |
| PostgreSQL | localhost:5432 | ✅ Running |
| Redis | localhost:6379 | ✅ Running (Docker) |
| pgweb (DB GUI) | http://localhost:5050 | ✅ Running (Docker) |

**Pages:**
| Route | Page | Data Source | Status |
|-------|------|-------------|--------|
| `/` | HomePage | Static Figma export | ✅ Live |
| `/about` | AboutUsPage | Static Figma export | ✅ Live |
| `/products` | ProductsPage | **Dynamic — API** `/products` | ✅ Live (Phase 4) |
| `/products/:slug` | ProductDetailPage | **Dynamic — API** `/products/slug/:slug` | ✅ Live (Phase 4) |
| `/what-we-do` | WhatWeDoPage | Static Figma export | ✅ Live |
| `/our-services` | OurServicesPage | **Dynamic — API** `/services` | ✅ Live (Phase 4) |
| `/our-services/:slug` | ServiceDetailPage | **Dynamic — API** `/services/slug/:slug` | ✅ Live (Phase 4) |
| `/oil-gas` | OilGasPage | Static Figma export | ✅ Live |
| `/news-media` | NewsMediaPage | **Dynamic — API** `/articles` | ✅ Live (Phase 3) |
| `/news/:slug` | ArticleDetailPage | **Dynamic — API** `/articles/slug/:slug` | ✅ Live (Phase 3) |
| `/contact` | ContactPage | **Dynamic — API** `/locations`, inquiry form | ✅ Live (Phase 7) |
| `/pricing` | PricingPage | Protected — Dynamic (Phase 5 live data) | ✅ Live (auth-gated + real-time pricing) |
| `/subscribe` | SubscriptionPage | Protected — Dynamic plan selection | ✅ Live (Phase 6) |
| `/payment` | PaymentPage | Protected — Mock payment flow | ✅ Live (Phase 6) |
| `/payment/callback` | PaymentCallbackPage | Protected — Payment verification | ✅ Live (Phase 6) |
| `/dashboard` | UserDashboardPage | Protected — User subscription & history | ✅ Live (Phase 6) |
| `/invoices` | InvoicePage | Protected — User payment invoices from API | ✅ Live (Phase 8) |
| `/invoices/:id` | InvoiceDetailPage | Protected — Printable invoice detail | ✅ Live (Phase 8) |
| `/faq` | FAQ | Static pages (data in admin panel) | ✅ Available (Phase 4) |
| `/login` | LoginPage | Auth API | ✅ Live |
| `/register` | RegisterPage | Auth API | ✅ Live |
| `/forgot-password` | ForgotPasswordPage | Auth API | ✅ Live |
| `/reset-password` | ResetPasswordPage | Auth API | ✅ Live |
| `/*` | NotFoundPage | 404 catch-all | ✅ Live (Phase 9) |

> **Note:** `/news-media`, `/news/:slug`, `/products`, `/products/:slug`, `/our-services`, and `/our-services/:slug` are fully dynamic as of Phase 4. All other public pages (Home, About, What We Do, Oil & Gas) use Figma exports with responsive CSS scaler (Phase 9). 404 page catches all unmapped routes.

**Frontend Libraries:**
- UI: shadcn/ui (46 components), Radix UI, MUI, Lucide icons
- Charts: Recharts | Forms: React Hook Form | Animation: Motion (Framer Motion)
- State: Zustand | HTTP: Axios | Router: React Router v7

**Backend:**
- Express.js + TypeScript + Prisma ORM
- Auth: JWT (access token 15m) + Refresh token (7d, httpOnly cookie)
- Security: Helmet, CORS, CSRF (Double Submit Cookie), Rate limiting
- Database: PostgreSQL 16, full schema migrated, seed data loaded

---

## 2. Tech Stack (Final)

| Layer | Technology | Justification |
|-------|------------|---------------|
| Frontend (Public) | React 18 + Vite + TailwindCSS v4 + shadcn/ui + React Router v7 | Already built |
| Frontend (Admin) | React Admin + Vite | Rapid CRUD development, built-in data providers |
| Backend | Express.js + TypeScript | Node.js requirement, mature ecosystem |
| Validation | Zod | Type-safe validation, Prisma integration |
| ORM | Prisma | Type-safe, auto-migrations, great DX |
| Database | PostgreSQL 16 (pgweb for management GUI) | Requirement, robust relational DB |
| Cache | Redis (Phase 5+) | Distributed caching, SSE integration |
| File Storage | Local disk (dev) / S3-compatible (prod) | Cost-effective, scalable |
| Email | Nodemailer (dev) / SendGrid (prod) | Simple SMTP dev, reliable prod |
| Payment | ZarinPal (Iran) + Stripe (International) | Dual market support |
| Realtime | SSE (Server-Sent Events) for pricing | Simpler than WebSocket for one-way data |
| Task Queue | node-cron (pricing sync, cleanup jobs) | Lightweight, no external dependency |
| Logging | Winston + Morgan | Structured logging |
| API Docs | Swagger/OpenAPI via swagger-jsdoc | Auto-generated docs |
| Monorepo | npm workspaces | Simple, no extra tooling |
| Containerization | Docker Compose | PostgreSQL + Redis + pgAdmin |

---

## 3. Monorepo Structure

```
naftoon/
├── apps/
│   ├── web/                          # Public frontend (migrate current project here)
│   │   ├── src/
│   │   │   ├── app/
│   │   │   │   ├── components/
│   │   │   │   │   ├── pages/        # 9 public pages + article detail
│   │   │   │   │   │   ├── HomePage.tsx          # ✅ Static Figma
│   │   │   │   │   │   ├── AboutUsPage.tsx        # ✅ Static Figma
│   │   │   │   │   │   ├── ProductsPage.tsx       # ✅ Phase 4 — Dynamic (products API)
│   │   │   │   │   │   ├── WhatWeDoPage.tsx       # ✅ Static Figma
│   │   │   │   │   │   ├── OurServicesPage.tsx    # ✅ Phase 4 — Dynamic (services API)
│   │   │   │   │   │   ├── OilGasPage.tsx         # ✅ Static Figma
│   │   │   │   │   │   ├── NewsMediaPage.tsx      # ✅ Phase 3 — Dynamic (articles API)
│   │   │   │   │   │   ├── NewsPage.tsx           # ✅ Static Figma
│   │   │   │   │   │   └── PricingPage.tsx        # ✅ Auth-protected static
│   │   │   │   │   ├── ui/           # shadcn/ui components (46 existing)
│   │   │   │   │   ├── shared/       # Header, Footer, Layout, SEO
│   │   │   │   │   └── features/     # Feature-specific components
│   │   │   │   │       ├── auth/         # ✅ Phase 2 — LoginPage, RegisterPage, ProtectedRoute, RoleGuard
│   │   │   │   │       ├── articles/     # ✅ Phase 3 — ArticleCard, ArticleDetail, CategoryFilter
│   │   │   │   │       ├── products/     # ✅ Phase 4 — ProductCard, ProductFilter, ProductDetail
│   │   │   │   │       ├── pricing/      # ✅ Phase 5 — PriceChart, CurrencyToggle, PriceTable, PriceExport
│   │   │   │   │       ├── services/     # ✅ Phase 4 — ServiceCard, ServiceDetail
│   │   │   │   │       └── subscription/ # ⏳ Phase 7 — PlanCard, PaymentForm, UserDashboard
│   │   │   │   ├── hooks/            # Custom React hooks
│   │   │   │   │   ├── useAuth.ts          # ✅ Phase 2
│   │   │   │   │   ├── useArticles.ts      # ✅ Phase 3 — useArticles + useArticle
│   │   │   │   │   ├── useProducts.ts      # ✅ Phase 4 — useProducts + useProduct
│   │   │   │   │   ├── useServices.ts      # ✅ Phase 4 — useServices + useService
│   │   │   │   │   ├── usePricing.ts       # ✅ Phase 5
│   │   │   │   │   └── useInfiniteQuery.ts # ⏳ Phase 4+
│   │   │   │   ├── services/         # API client layer
│   │   │   │   │   ├── api.ts                  # ✅ Phase 2 — Axios instance + interceptors + auto-refresh
│   │   │   │   │   ├── auth.service.ts         # ✅ Phase 2
│   │   │   │   │   ├── articles.service.ts     # ✅ Phase 3 — listArticles, getArticleBySlug
│   │   │   │   │   ├── products.service.ts     # ✅ Phase 4 — listProducts, getProductBySlug, compareProducts
│   │   │   │   │   ├── services.service.ts     # ✅ Phase 4 — listServices, getServiceBySlug
│   │   │   │   │   ├── pricing.service.ts      # ✅ Phase 5
│   │   │   │   │   ├── inquiries.service.ts    # ⏳ Phase 6
│   │   │   │   │   └── subscription.service.ts # ⏳ Phase 7
│   │   │   │   ├── store/            # Zustand state management
│   │   │   │   │   ├── auth.store.ts
│   │   │   │   │   ├── pricing.store.ts
│   │   │   │   │   └── ui.store.ts
│   │   │   │   ├── types/            # TypeScript types (import from shared)
│   │   │   │   ├── utils/            # Helpers (formatDate, formatPrice, etc.)
│   │   │   │   ├── routes.ts         # Updated router with auth guards
│   │   │   │   └── App.tsx
│   │   │   ├── imports/              # Figma exports (existing, phase out over time)
│   │   │   ├── assets/               # Static assets (existing)
│   │   │   └── styles/               # CSS (existing)
│   │   ├── index.html
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   └── vite.config.ts
│   │
│   ├── admin/                        # Admin Panel
│   │   ├── src/
│   │   │   ├── resources/            # CRUD resources
│   │   │   │   ├── articles/         # ✅ Phase 3 — ArticleList, ArticleCreate, ArticleEdit
│   │   │   │   │   └── index.tsx     #   Status badges, category filter, search, tags input
│   │   │   │   ├── media/            # ✅ Phase 3 — MediaList (preview), MediaEdit (alt/folder)
│   │   │   │   │   └── index.tsx
│   │   │   │   ├── users/            # ✅ Phase 2 — UserList, UserEdit (role management)
│   │   │   │   │   └── index.tsx
│   │   │   │   ├── products/         # ✅ Phase 4 — ProductList, ProductCreate, ProductEdit (images, certifications)
│   │   │   │   ├── services/         # ✅ Phase 4 — ServiceList, ServiceCreate, ServiceEdit (case studies)
│   │   │   │   ├── testimonials/     # ✅ Phase 4 — TestimonialList, TestimonialCreate, TestimonialEdit
│   │   │   │   ├── faq/              # ✅ Phase 4 — FaqList, FaqCreate, FaqEdit
│   │   │   │   ├── team-members/     # ✅ Phase 4 — TeamList, TeamCreate, TeamEdit
│   │   │   │   ├── locations/        # ✅ Phase 4 — LocationList, LocationCreate, LocationEdit
│   │   │   │   ├── subscriptions/    # ⏳ Phase 6+
│   │   │   │   ├── inquiries/        # ⏳ Phase 6
│   │   │   │   └── pricing/          # ✅ Phase 5
│   │   │   ├── components/           # Custom admin components
│   │   │   │   ├── Dashboard.tsx         # ⏳ Analytics dashboard
│   │   │   │   ├── RichTextEditor.tsx    # ⏳ TipTap or Quill editor
│   │   │   │   └── MediaLibrary.tsx      # ⏳ Advanced media picker
│   │   │   ├── providers/
│   │   │   │   ├── authProvider.ts       # ✅ Phase 2 — JWT auth for React Admin
│   │   │   │   └── dataProvider.ts       # ✅ Phase 2 — REST data provider
│   │   │   └── App.tsx
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   └── vite.config.ts
│   │
│   └── api/                          # Backend API
│       ├── src/
│       │   ├── config/
│       │   │   ├── env.ts                # Environment validation with Zod
│       │   │   ├── database.ts           # Prisma client singleton
│       │   │   ├── cache.ts              # Cache abstraction (node-cache → Redis)
│       │   │   ├── email.ts              # Email transport config
│       │   │   └── storage.ts            # File storage config (local/S3)
│       │   ├── middleware/
│       │   │   ├── auth.middleware.ts     # JWT verification
│       │   │   ├── rbac.middleware.ts     # Role-based access control
│       │   │   ├── validate.middleware.ts # Zod schema validation
│       │   │   ├── error.middleware.ts    # Global error handler
│       │   │   ├── rateLimit.middleware.ts
│       │   │   ├── csrf.middleware.ts     # CSRF protection
│       │   │   ├── upload.middleware.ts   # Multer file upload
│       │   │   └── logger.middleware.ts   # Request logging (Morgan)
│       │   ├── modules/
│       │   │   ├── auth/
│       │   │   │   ├── auth.controller.ts
│       │   │   │   ├── auth.service.ts
│       │   │   │   ├── auth.routes.ts
│       │   │   │   └── auth.schema.ts    # Zod schemas
│       │   │   ├── users/
│       │   │   │   ├── users.controller.ts
│       │   │   │   ├── users.service.ts
│       │   │   │   ├── users.routes.ts
│       │   │   │   └── users.schema.ts
│       │   │   ├── articles/
│       │   │   │   ├── articles.controller.ts
│       │   │   │   ├── articles.service.ts
│       │   │   │   ├── articles.routes.ts
│       │   │   │   └── articles.schema.ts
│       │   │   ├── products/          # ✅ Phase 4 — listProducts, getProductBySlug, compareProducts, trackDatasheet
│       │   │   │   ├── products.controller.ts
│       │   │   │   ├── products.service.ts
│       │   │   │   ├── products.routes.ts
│       │   │   │   └── products.schema.ts
│       │   │   ├── services/          # ✅ Phase 4 — listServices, getServiceBySlug, nested caseStudies CRUD
│       │   │   │   ├── services.controller.ts
│       │   │   │   ├── services.service.ts
│       │   │   │   ├── services.routes.ts
│       │   │   │   └── services.schema.ts
│       │   │   ├── pricing/
│       │   │   │   ├── pricing.controller.ts
│       │   │   │   ├── pricing.service.ts
│       │   │   │   ├── pricing.routes.ts
│       │   │   │   ├── pricing.schema.ts
│       │   │   │   ├── pricing.cron.ts       # Scheduled price sync
│       │   │   │   └── adapters/             # Provider adapters
│       │   │   │       ├── pricing.adapter.ts    # Interface
│       │   │   │       ├── platts.adapter.ts
│       │   │   │       ├── argus.adapter.ts
│       │   │   │       └── mock.adapter.ts       # For development
│       │   │   ├── subscriptions/
│       │   │   │   ├── subscriptions.controller.ts
│       │   │   │   ├── subscriptions.service.ts
│       │   │   │   ├── subscriptions.routes.ts
│       │   │   │   └── subscriptions.schema.ts
│       │   │   ├── payments/
│       │   │   │   ├── payments.controller.ts
│       │   │   │   ├── payments.service.ts
│       │   │   │   ├── payments.routes.ts
│       │   │   │   └── gateways/
│       │   │   │       ├── payment.gateway.ts    # Interface
│       │   │   │       ├── zarinpal.gateway.ts
│       │   │   │       └── stripe.gateway.ts
│       │   │   ├── inquiries/
│       │   │   │   ├── inquiries.controller.ts
│       │   │   │   ├── inquiries.service.ts
│       │   │   │   ├── inquiries.routes.ts
│       │   │   │   └── inquiries.schema.ts
│       │   │   ├── media/             # ✅ Phase 3 — listMedia, uploadMedia, updateMedia
│       │   │   │   ├── media.controller.ts
│       │   │   │   ├── media.service.ts
│       │   │   │   ├── media.routes.ts
│       │   │   │   └── media.schema.ts
│       │   │   ├── pages/              # ⏳ Phase 8+ (dynamic page builder)
│       │   │   │   ├── pages.controller.ts
│       │   │   │   ├── pages.service.ts
│       │   │   │   ├── pages.routes.ts
│       │   │   │   └── pages.schema.ts
│       │   │   ├── faq/                # ✅ Phase 4 — listFaq, getFaqById, CRUD + sort order
│       │   │   │   ├── faq.controller.ts
│       │   │   │   ├── faq.service.ts
│       │   │   │   ├── faq.routes.ts
│       │   │   │   └── faq.schema.ts
│       │   │   ├── testimonials/       # ✅ Phase 4 — listTestimonials (with serviceId filter), CRUD
│       │   │   │   ├── testimonials.controller.ts
│       │   │   │   ├── testimonials.service.ts
│       │   │   │   ├── testimonials.routes.ts
│       │   │   │   └── testimonials.schema.ts
│       │   │   ├── team/               # ✅ Phase 4 — listTeamMembers, getTeamMemberById, CRUD + sort order
│       │   │   │   ├── team.controller.ts
│       │   │   │   ├── team.service.ts
│       │   │   │   ├── team.routes.ts
│       │   │   │   └── team.schema.ts
│       │   │   ├── locations/          # ✅ Phase 4 — listLocations, getLocationById, CRUD (Decimal serialization)
│       │   │   │   ├── locations.controller.ts
│       │   │   │   ├── locations.service.ts
│       │   │   │   ├── locations.routes.ts
│       │   │   │   └── locations.schema.ts
│       │   │   ├── analytics/
│       │   │   │   ├── analytics.controller.ts
│       │   │   │   ├── analytics.service.ts
│       │   │   │   └── analytics.routes.ts
│       │   │   └── settings/
│       │   │       ├── settings.controller.ts
│       │   │       ├── settings.service.ts
│       │   │       ├── settings.routes.ts
│       │   │       └── settings.schema.ts
│       │   ├── shared/
│       │   │   ├── pagination.ts         # ✅ Phase 2 — getPaginationParams, buildPaginationMeta
│       │   │   ├── slug.ts               # ✅ Phase 3 — generateSlug (title → url-safe slug)
│       │   │   ├── sanitize.ts           # ✅ Phase 3 — sanitizeHtml (DOMPurify + jsdom, server-side)
│       │   │   ├── cache.ts              # ✅ Phase 5 — Cache wrapper (node-cache → Redis)
│       │   │   ├── logger.ts             # ✅ Phase 1 — Winston logger
│       │   │   ├── email.ts              # ⏳ Phase 6 — Email sender utility
│       │   │   └── storage.ts            # ⏳ Phase 8 — File storage (local/S3)
│       │   ├── config/
│       │   │   └── database.ts           # ✅ Phase 1 — Prisma client singleton
│       │   ├── types/
│       │   │   └── express.d.ts          # ✅ Phase 2 — Express request extension (req.user)
│       │   └── app.ts                    # ✅ Phase 1-3 — Express app setup & route registration
│       ├── prisma/
│       │   ├── schema.prisma
│       │   ├── migrations/
│       │   └── seed.ts                   # Seed data for development
│       ├── uploads/                      # Local file uploads (dev only, gitignored)
│       ├── package.json
│       └── tsconfig.json
│
├── packages/
│   └── shared/                       # Shared types & constants
│       ├── src/
│       │   ├── types/
│       │   │   ├── user.types.ts
│       │   │   ├── article.types.ts
│       │   │   ├── product.types.ts
│       │   │   ├── service.types.ts
│       │   │   ├── pricing.types.ts
│       │   │   ├── inquiry.types.ts
│       │   │   ├── subscription.types.ts
│       │   │   └── api.types.ts          # API response wrappers
│       │   ├── constants/
│       │   │   ├── roles.ts
│       │   │   ├── categories.ts
│       │   │   ├── plans.ts
│       │   │   └── currencies.ts
│       │   └── index.ts
│       ├── package.json
│       └── tsconfig.json
│
├── docker-compose.yml
├── docker-compose.prod.yml
├── .env.example
├── .gitignore
├── package.json                      # Root workspace config
├── tsconfig.base.json                # Shared TypeScript config
└── ARCHITECTURE.md                   # This file
```

---

## 4. Database Schema (Prisma — Complete)

```prisma
// prisma/schema.prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// ============================================================
// USERS & AUTH
// ============================================================

enum Role {
  SUPER_ADMIN
  ADMIN
  EDITOR
  USER
}

model User {
  id                 Int            @id @default(autoincrement())
  email              String         @unique
  passwordHash       String
  role               Role           @default(USER)
  firstName          String?
  lastName           String?
  phone              String?
  company            String?
  isActive           Boolean        @default(true)
  emailVerified      Boolean        @default(false)
  emailVerifyToken   String?
  passwordResetToken String?
  passwordResetExpiry DateTime?
  refreshToken       String?
  lastLoginAt        DateTime?
  createdAt          DateTime       @default(now())
  updatedAt          DateTime       @updatedAt

  subscription       Subscription?
  inquiries          Inquiry[]      @relation("InquirySubmitter")
  assignedInquiries  Inquiry[]      @relation("InquiryAssignee")
  articles           Article[]      @relation("ArticleAuthor")

  @@index([email])
  @@index([role])
}

// ============================================================
// SUBSCRIPTIONS & PAYMENTS
// ============================================================

enum SubscriptionPlan {
  MONTHLY
  YEARLY
  ENTERPRISE
}

enum SubscriptionStatus {
  ACTIVE
  EXPIRED
  CANCELLED
  PENDING
}

model Subscription {
  id          Int                @id @default(autoincrement())
  userId      Int                @unique
  plan        SubscriptionPlan
  status      SubscriptionStatus @default(PENDING)
  startDate   DateTime
  endDate     DateTime
  autoRenew   Boolean            @default(false)
  createdAt   DateTime           @default(now())
  updatedAt   DateTime           @updatedAt

  user        User               @relation(fields: [userId], references: [id], onDelete: Cascade)
  payments    Payment[]

  @@index([status])
  @@index([endDate])
}

enum PaymentStatus {
  PENDING
  SUCCESS
  FAILED
  REFUNDED
}

enum PaymentGateway {
  ZARINPAL
  STRIPE
}

model Payment {
  id             Int            @id @default(autoincrement())
  subscriptionId Int
  amount         Decimal        @db.Decimal(12, 2)
  currency       String         @default("IRR") // IRR, USD, EUR
  gateway        PaymentGateway
  transactionId  String?        @unique
  authority      String?        // ZarinPal authority code
  status         PaymentStatus  @default(PENDING)
  paidAt         DateTime?
  metadata       Json?          // Gateway-specific metadata
  createdAt      DateTime       @default(now())

  subscription   Subscription   @relation(fields: [subscriptionId], references: [id])

  @@index([status])
  @@index([transactionId])
}

// ============================================================
// CONTENT — ARTICLES (NEWS & MEDIA)
// ============================================================

enum ArticleStatus {
  DRAFT
  REVIEW
  PUBLISHED
  ARCHIVED
}

enum ArticleCategory {
  CLIMATE_ENERGY
  SPEECHES
  ARTICLES
  PRESS_RELEASE
  INDUSTRY_NEWS
}

model Article {
  id            Int             @id @default(autoincrement())
  title         String
  slug          String          @unique
  content       String          // Sanitized HTML from rich text editor
  excerpt       String?         // Short summary for listing pages
  category      ArticleCategory
  tags          String[]
  coverImageId  Int?
  isExclusive   Boolean         @default(false) // Subscriber-only
  status        ArticleStatus   @default(DRAFT)
  publishedAt   DateTime?
  scheduledAt   DateTime?       // Schedule for future publication
  authorId      Int?
  viewCount     Int             @default(0)
  createdAt     DateTime        @default(now())
  updatedAt     DateTime        @updatedAt
  deletedAt     DateTime?       // Soft delete

  author        User?           @relation("ArticleAuthor", fields: [authorId], references: [id])
  coverImage    MediaAsset?     @relation(fields: [coverImageId], references: [id])

  @@index([slug])
  @@index([category])
  @@index([status, publishedAt])
  @@index([deletedAt])
}

// ============================================================
// CATALOG — PRODUCTS
// ============================================================

enum ProductCategory {
  CRUDE_OIL
  PETROCHEMICALS
  LUBRICANTS
  FUELS
  SPECIALTIES
}

model Product {
  id              Int             @id @default(autoincrement())
  name            String
  slug            String          @unique
  description     String
  shortDescription String?
  category        ProductCategory
  grade           String?         // Product grade (e.g., "API SN", "Euro 5")
  specifications  Json?           // { "viscosity": "10W-40", "flashPoint": "220C", ... }
  certifications  String[]        // ["ISO 9001", "API CI-4", ...]
  packaging       Json?           // { "types": ["barrel", "IBC"], "sizes": ["200L", "1000L"] }
  regionalAvailability String[]   // ["Middle East", "Europe", "Asia"]
  datasheetUrl    String?
  safetyDataSheet String?         // SDS/MSDS document URL
  images          String[]        // Array of image URLs
  isActive        Boolean         @default(true)
  sortOrder       Int             @default(0)
  createdAt       DateTime        @default(now())
  updatedAt       DateTime        @updatedAt
  deletedAt       DateTime?

  inquiries       Inquiry[]       @relation("ProductInquiry")
  priceData       PriceData[]

  @@index([slug])
  @@index([category])
  @@index([isActive])
  @@index([deletedAt])
}

// ============================================================
// CATALOG — SERVICES
// ============================================================

enum ServiceCategory {
  SUPPLY_CHAIN_LOGISTICS
  TECHNICAL_CONSULTING
  REFINING_SOLUTIONS
  CUSTOM_FORMULATION
  QUALITY_TESTING
  SUSTAINABILITY
}

model Service {
  id            Int              @id @default(autoincrement())
  name          String
  slug          String           @unique
  description   String
  shortDescription String?
  category      ServiceCategory
  serviceAreas  Json?            // [{ "name": "Middle East", "lat": 25.0, "lng": 51.0 }, ...]
  processFlow   Json?            // Steps: [{ "step": 1, "title": "...", "description": "..." }]
  isActive      Boolean          @default(true)
  sortOrder     Int              @default(0)
  createdAt     DateTime         @default(now())
  updatedAt     DateTime         @updatedAt
  deletedAt     DateTime?

  caseStudies   CaseStudy[]
  testimonials  Testimonial[]
  inquiries     Inquiry[]        @relation("ServiceInquiry")

  @@index([slug])
  @@index([category])
  @@index([isActive])
  @@index([deletedAt])
}

model CaseStudy {
  id          Int      @id @default(autoincrement())
  serviceId   Int
  title       String
  description String
  results     String?  // Measurable outcomes
  imageUrl    String?
  clientName  String?
  sortOrder   Int      @default(0)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  service     Service  @relation(fields: [serviceId], references: [id], onDelete: Cascade)
}

// ============================================================
// PRICING — MARKET DATA
// ============================================================

model PriceData {
  id          Int      @id @default(autoincrement())
  productId   Int?
  productCode String   // External code (e.g., "BRENT", "WTI", "HDPE")
  productName String   // Display name
  price       Decimal  @db.Decimal(12, 4)
  prevPrice   Decimal? @db.Decimal(12, 4) // For change calculation
  currency    String   @default("USD")
  unit        String?  // "per barrel", "per ton", "per gallon"
  source      String   // "platts", "argus", "icis", "manual"
  isExclusive Boolean  @default(false) // Subscriber-only data point
  timestamp   DateTime
  createdAt   DateTime @default(now())

  product     Product? @relation(fields: [productId], references: [id])

  @@index([productCode, timestamp])
  @@index([source, timestamp])
  @@index([isExclusive])
  @@unique([productCode, source, timestamp]) // Prevent duplicate entries
}

model PriceSource {
  id          Int      @id @default(autoincrement())
  name        String   @unique // "platts", "argus", "icis"
  displayName String
  apiEndpoint String?
  apiKey      String?  // Encrypted in practice
  isActive    Boolean  @default(true)
  syncInterval Int     @default(300) // Seconds between syncs
  lastSyncAt  DateTime?
  lastError   String?
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}

// ============================================================
// INQUIRIES & SALES
// ============================================================

enum InquiryType {
  SALES
  SERVICE
  GENERAL
  QUOTE_REQUEST
}

enum InquiryStatus {
  NEW
  IN_PROGRESS
  RESOLVED
  CLOSED
}

model Inquiry {
  id          Int           @id @default(autoincrement())
  type        InquiryType
  productId   Int?
  serviceId   Int?
  name        String
  email       String
  phone       String?
  company     String?
  country     String?
  message     String
  status      InquiryStatus @default(NEW)
  priority    Int           @default(0) // 0=normal, 1=high, 2=urgent
  assignedTo  Int?
  internalNote String?      // Admin-only notes
  submittedBy Int?          // If logged-in user submitted
  createdAt   DateTime      @default(now())
  updatedAt   DateTime      @updatedAt

  product     Product?      @relation("ProductInquiry", fields: [productId], references: [id])
  service     Service?      @relation("ServiceInquiry", fields: [serviceId], references: [id])
  assignee    User?         @relation("InquiryAssignee", fields: [assignedTo], references: [id])
  submitter   User?         @relation("InquirySubmitter", fields: [submittedBy], references: [id])

  @@index([status])
  @@index([type])
  @@index([assignedTo])
}

// ============================================================
// MEDIA LIBRARY
// ============================================================

model MediaAsset {
  id          Int      @id @default(autoincrement())
  filename    String
  originalName String
  url         String
  mimeType    String
  size        Int      // Bytes
  width       Int?     // For images
  height      Int?     // For images
  altText     String?
  folder      String?  // Virtual folder for organization
  uploadedBy  Int?
  createdAt   DateTime @default(now())

  articles    Article[]

  @@index([mimeType])
  @@index([folder])
}

// ============================================================
// CMS — PAGES
// ============================================================

model Page {
  id          Int      @id @default(autoincrement())
  title       String
  slug        String   @unique // "home", "about", "contact"
  content     Json     // Flexible JSON content blocks
  metaTitle   String?
  metaDescription String?
  ogImage     String?
  isPublished Boolean  @default(false)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@index([slug])
}

// ============================================================
// COMPANY — TEAM, TESTIMONIALS, FAQ, LOCATIONS
// ============================================================

model TeamMember {
  id          Int      @id @default(autoincrement())
  name        String
  title       String   // Job title
  bio         String?
  imageUrl    String?
  email       String?
  linkedIn    String?
  sortOrder   Int      @default(0)
  isActive    Boolean  @default(true)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}

model Testimonial {
  id          Int      @id @default(autoincrement())
  serviceId   Int?
  clientName  String
  clientTitle String?  // Job title
  company     String?
  content     String
  rating      Int?     // 1-5
  imageUrl    String?
  isActive    Boolean  @default(true)
  sortOrder   Int      @default(0)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  service     Service? @relation(fields: [serviceId], references: [id])
}

model FAQ {
  id          Int      @id @default(autoincrement())
  question    String
  answer      String
  category    String?  // "general", "products", "services", "pricing", "payment"
  sortOrder   Int      @default(0)
  isActive    Boolean  @default(true)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@index([category])
}

model OfficeLocation {
  id          Int      @id @default(autoincrement())
  name        String   // "Tehran HQ", "Dubai Office"
  address     String
  city        String
  country     String
  latitude    Decimal? @db.Decimal(10, 7)
  longitude   Decimal? @db.Decimal(10, 7)
  phone       String?
  email       String?
  isHQ        Boolean  @default(false)
  isActive    Boolean  @default(true)
  sortOrder   Int      @default(0)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}

// ============================================================
// SYSTEM
// ============================================================

model SiteSetting {
  id        Int      @id @default(autoincrement())
  key       String   @unique
  value     Json
  group     String   @default("general") // "general", "seo", "email", "pricing", "payment"
  updatedAt DateTime @updatedAt

  @@index([group])
}

model AuditLog {
  id        Int      @id @default(autoincrement())
  userId    Int?
  action    String   // "CREATE", "UPDATE", "DELETE", "LOGIN", "LOGOUT"
  entity    String   // "Article", "Product", etc.
  entityId  Int?
  oldValue  Json?
  newValue  Json?
  ip        String?
  userAgent String?
  createdAt DateTime @default(now())

  @@index([userId])
  @@index([entity, entityId])
  @@index([createdAt])
}
```

---

## 5. API Endpoints (Complete — Versioned)

Base URL: `/api/v1`

### 5.1 Authentication

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/auth/register` | Public | Register new user |
| POST | `/auth/login` | Public | Login → JWT + refresh token (httpOnly cookie) |
| POST | `/auth/refresh` | Cookie | Refresh access token |
| POST | `/auth/logout` | User | Invalidate refresh token |
| GET | `/auth/me` | User | Get current user profile |
| PUT | `/auth/me` | User | Update profile |
| POST | `/auth/forgot-password` | Public | Send password reset email |
| POST | `/auth/reset-password` | Public | Reset password with token |
| POST | `/auth/verify-email` | Public | Verify email with token |
| PUT | `/auth/change-password` | User | Change password (requires current password) |

### 5.2 Users (Admin)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/users` | Admin | List users (pagination, filter by role/status) |
| GET | `/users/:id` | Admin | Get user details |
| PUT | `/users/:id` | Admin | Update user (role, status) |
| DELETE | `/users/:id` | SuperAdmin | Deactivate user (soft) |

### 5.3 Articles (News & Media) ✅ Phase 3 — Complete

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/articles/rss` | Public | RSS feed (XML) — must be before `/:id` |
| GET | `/articles` | Public (optional auth) | List articles — public sees PUBLISHED only; admin sees all |
| GET | `/articles/slug/:slug` | Public (optional auth) | Get article by slug — exclusive articles require auth |
| GET | `/articles/:id` | EDITOR+ | Get article by numeric ID (admin use) |
| POST | `/articles` | EDITOR+ | Create article (always starts as DRAFT) |
| PUT | `/articles/:id` | EDITOR+ | Update article (EDITOR can only edit own articles) |
| PATCH | `/articles/:id/status` | EDITOR+ | Change status → sets publishedAt when PUBLISHED |
| DELETE | `/articles/:id` | ADMIN | Soft delete (sets deletedAt + status=ARCHIVED) |

**Query params for GET /articles:**
```
?page=1&limit=10&category=CLIMATE_ENERGY&tag=opec&search=oil+price
&status=PUBLISHED&authorId=2&sortBy=publishedAt&order=desc
```

**Article categories:**
- `CLIMATE_ENERGY` — Climate & Energy
- `SPEECHES` — Speeches
- `ARTICLES` — Articles
- `PRESS_RELEASE` — Press Release
- `INDUSTRY_NEWS` — Industry News

**Article status workflow:**
```
DRAFT → REVIEW → PUBLISHED → ARCHIVED
         (Editor submits)  (Admin publishes, sets publishedAt)
```

**Content security:** All article `content` is sanitized with DOMPurify (server-side via jsdom) before saving to DB.

### 5.4 Products

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/products` | Public | List products (pagination, filter by category/grade) |
| GET | `/products/:slug` | Public | Get product details |
| GET | `/products/compare` | Public | Compare products (?ids=1,2,3,4 max 4) |
| GET | `/products/:id/datasheet` | Public | Download datasheet (track downloads) |
| POST | `/products` | Admin | Create product |
| PUT | `/products/:id` | Admin | Update product |
| DELETE | `/products/:id` | Admin | Soft delete product |

**Query params for GET /products:**
```
?page=1&limit=12&category=PETROCHEMICALS&grade=premium&certification=ISO9001&region=Middle+East&search=hdpe&sortBy=name&order=asc
```

### 5.5 Services

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/services` | Public | List services |
| GET | `/services/:slug` | Public | Get service with case studies & testimonials |
| POST | `/services` | Admin | Create service |
| PUT | `/services/:id` | Admin | Update service |
| DELETE | `/services/:id` | Admin | Soft delete service |
| POST | `/services/:id/case-studies` | Admin | Add case study |
| PUT | `/services/:id/case-studies/:csId` | Admin | Update case study |
| DELETE | `/services/:id/case-studies/:csId` | Admin | Delete case study |

### 5.6 Pricing

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/pricing/latest` | Public* | Latest prices (*limited for free, full for subscriber) |
| GET | `/pricing/history/:productCode` | Subscriber | Historical time-series data |
| GET | `/pricing/chart/:productCode` | Subscriber | Chart-optimized data (aggregated) |
| GET | `/pricing/stream` | Subscriber | SSE endpoint for real-time updates |
| GET | `/pricing/sources` | Admin | List price sources |
| POST | `/pricing/sources` | Admin | Add price source |
| PUT | `/pricing/sources/:id` | Admin | Update price source |
| POST | `/pricing/sync` | Admin | Trigger manual sync |
| POST | `/pricing/manual` | Admin | Manual price entry |
| GET | `/pricing/export` | Subscriber | Export data as CSV |

**Query params for GET /pricing/latest:**
```
?currency=USD&category=CRUDE_OIL
```
**Query params for GET /pricing/history/:productCode:**
```
?from=2025-01-01&to=2025-12-31&interval=daily&currency=USD
```

### 5.7 Subscriptions

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/subscriptions/plans` | Public | List available plans with pricing |
| POST | `/subscriptions/subscribe` | User | Create subscription → redirect to payment |
| GET | `/subscriptions/mine` | User | Current subscription status |
| POST | `/subscriptions/cancel` | User | Cancel subscription |
| GET | `/subscriptions` | Admin | List all subscriptions |
| PUT | `/subscriptions/:id` | Admin | Update subscription (extend, change plan) |

### 5.8 Payments

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/payments/zarinpal/callback` | Public | ZarinPal payment verification callback |
| POST | `/payments/stripe/webhook` | Public | Stripe webhook |
| GET | `/payments/history` | User | User's payment history |
| GET | `/payments` | Admin | All payments |

### 5.9 Inquiries

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/inquiries` | Public | Submit inquiry (with rate limiting & captcha) |
| GET | `/inquiries` | Admin | List inquiries (filter by type/status) |
| GET | `/inquiries/:id` | Admin | Get inquiry details |
| PUT | `/inquiries/:id` | Admin | Update inquiry (status, assignee, internal note) |
| DELETE | `/inquiries/:id` | Admin | Delete inquiry |

### 5.10 Media ✅ Phase 3 — Complete

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/media/upload` | EDITOR+ | Upload single file (multipart, field: `file`) |
| POST | `/media/upload/bulk` | EDITOR+ | Upload up to 10 files (field: `files`) |
| GET | `/media` | EDITOR+ | List media (filter: folder, mimeType, search) |
| GET | `/media/:id` | EDITOR+ | Get media asset details |
| PUT | `/media/:id` | EDITOR+ | Update alt text, folder |
| DELETE | `/media/:id` | ADMIN | Delete file from disk + DB record |

**Allowed types:** `jpg, png, webp, gif, svg, pdf, mp4, webm` — Max size: **10 MB**
**Storage (dev):** `apps/api/uploads/` served at `GET /uploads/{filename}`

### 5.11 Pages (CMS)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/pages/:slug` | Public | Get page content by slug |
| GET | `/pages` | Admin | List all pages |
| PUT | `/pages/:id` | Editor | Update page content |

### 5.12 FAQ

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/faq` | Public | List FAQs (filter by category) |
| POST | `/faq` | Admin | Create FAQ |
| PUT | `/faq/:id` | Admin | Update FAQ |
| DELETE | `/faq/:id` | Admin | Delete FAQ |
| PATCH | `/faq/reorder` | Admin | Reorder FAQs |

### 5.13 Testimonials

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/testimonials` | Public | List active testimonials |
| POST | `/testimonials` | Admin | Create testimonial |
| PUT | `/testimonials/:id` | Admin | Update testimonial |
| DELETE | `/testimonials/:id` | Admin | Delete testimonial |

### 5.14 Team Members

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/team` | Public | List active team members (sorted) |
| POST | `/team` | Admin | Add team member |
| PUT | `/team/:id` | Admin | Update team member |
| DELETE | `/team/:id` | Admin | Delete team member |
| PATCH | `/team/reorder` | Admin | Reorder team |

### 5.15 Office Locations

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/locations` | Public | List office locations |
| POST | `/locations` | Admin | Add location |
| PUT | `/locations/:id` | Admin | Update location |
| DELETE | `/locations/:id` | Admin | Delete location |

### 5.16 Analytics (Admin)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/analytics/dashboard` | Admin | Overview stats |
| GET | `/analytics/users` | Admin | User growth, active users |
| GET | `/analytics/subscriptions` | Admin | Subscription metrics |
| GET | `/analytics/inquiries` | Admin | Inquiry breakdown |
| GET | `/analytics/content` | Admin | Popular articles, products |
| GET | `/analytics/pricing` | Admin | API sync status, data freshness |

### 5.17 Settings (Admin)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/settings/:group` | Admin | Get settings by group |
| PUT | `/settings/:group` | SuperAdmin | Update settings |

### 5.18 SEO & Public Utilities

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/sitemap.xml` | Public | Auto-generated sitemap |
| GET | `/robots.txt` | Public | Robots.txt |
| GET | `/health` | Public | Health check |

---

## 6. API Response Format (Standard)

```typescript
// Success response
{
  "success": true,
  "data": { ... },
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 156,
    "totalPages": 16
  }
}

// Error response
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input",
    "details": [
      { "field": "email", "message": "Invalid email format" }
    ]
  }
}
```

---

## 7. Authentication & Authorization Flow

### JWT Strategy
```
Access Token:  15 minutes TTL, stored in memory (frontend)
Refresh Token: 7 days TTL, stored in httpOnly cookie + DB
CSRF Token:    Sent via X-CSRF-Token header, validated on state-changing requests
```

### RBAC Matrix

| Resource | SUPER_ADMIN | ADMIN | EDITOR | USER | Public |
|----------|:-----------:|:-----:|:------:|:----:|:------:|
| Users CRUD | full | read + update | - | own profile | - |
| Articles | full | full | create + own edit | read | read (public) |
| Products CRUD | full | full | read | read | read |
| Services CRUD | full | full | read | read | read |
| Pricing (full) | full | full | read | subscriber | limited |
| Subscriptions | full | full | read | own | plans only |
| Payments | full | read | - | own | - |
| Inquiries | full | full | read | submit | submit |
| Media | full | full | upload + own | - | - |
| Pages CMS | full | full | edit | - | read |
| FAQ/Team/etc | full | full | edit | - | read |
| Settings | full | read | - | - | - |
| Analytics | full | full | own content | - | - |

---

## 8. Key Architecture Patterns

### 8.1 Module Pattern (Backend)
Each module follows the same structure:
```
module/
├── module.controller.ts   # HTTP request handling, calls service
├── module.service.ts      # Business logic, calls Prisma
├── module.routes.ts       # Route definitions with middleware
└── module.schema.ts       # Zod validation schemas
```

Controller never accesses Prisma directly. Service never accesses `req`/`res`.

### 8.2 Adapter Pattern (Pricing APIs)
```typescript
// Interface that all pricing providers implement
interface PricingAdapter {
  name: string;
  fetchLatestPrices(): Promise<PriceDataInput[]>;
  fetchHistoricalPrices(code: string, from: Date, to: Date): Promise<PriceDataInput[]>;
  isAvailable(): Promise<boolean>;
}

// Swap providers without changing service logic
class PlattsAdapter implements PricingAdapter { ... }
class ArgusAdapter implements PricingAdapter { ... }
class MockAdapter implements PricingAdapter { ... } // For development
```

### 8.3 Gateway Pattern (Payments)
```typescript
interface PaymentGateway {
  name: string;
  createPayment(amount: number, currency: string, callbackUrl: string): Promise<PaymentInitResult>;
  verifyPayment(authority: string): Promise<PaymentVerifyResult>;
}

class ZarinPalGateway implements PaymentGateway { ... }
class StripeGateway implements PaymentGateway { ... }
```

### 8.4 Cache Strategy
```
Phase 1-4: node-cache (in-memory, single process)
Phase 5+:  Redis (shared cache, supports SSE pub/sub)

Cache targets:
- Pricing data: 5 min TTL (configurable per source)
- Product/Service lists: 10 min TTL
- CMS pages: 30 min TTL
- Static data (FAQ, team, locations): 1 hour TTL

Cache invalidation: On CUD operations via service layer
```

### 8.5 Frontend Static-to-Dynamic Migration
Each page will go through this transformation:
```
Phase N: Page connects to API
1. Extract hardcoded data from Figma component
2. Create API service function
3. Create custom hook (useProducts, useArticles, etc.)
4. Create feature components (ProductCard, ArticleCard, etc.)
5. Replace static content with dynamic data + loading/error states
6. Keep Figma layout structure, replace data source
```

---

## 9. Security Checklist

| Concern | Solution | Phase |
|---------|----------|-------|
| Input validation | Zod schemas on all endpoints | 1 |
| SQL Injection | Prisma ORM (parameterized queries) | 1 |
| XSS (stored) | DOMPurify sanitization on rich text input | 3 |
| XSS (reflected) | Helmet CSP headers | 1 |
| CSRF | Double-submit cookie pattern | 2 |
| Auth | JWT (short-lived) + refresh token (httpOnly) | 2 |
| RBAC | Middleware-based role checking | 2 |
| Rate limiting | express-rate-limit (IP-based + user-based) | 1 |
| File upload | Mime type validation, size limit, extension whitelist | 3 |
| Password storage | bcrypt (12 rounds) | 2 |
| API keys (pricing) | Encrypted at rest, server-side only | 5 |
| CORS | Whitelist frontend origins only | 1 |
| HTTPS | TLS termination at Nginx | 10 |
| Brute force | Login attempt limiting + lockout | 2 |
| Dependency audit | npm audit in CI | 10 |
| Sensitive data | Never expose passwordHash, tokens, API keys in responses | 1 |

---

## 10. Docker Compose

```yaml
# docker-compose.yml (Development)
version: '3.8'

services:
  postgres:
    image: postgres:16-alpine
    container_name: naftoon-db
    environment:
      POSTGRES_DB: naftoon
      POSTGRES_USER: naftoon_user
      POSTGRES_PASSWORD: ${DB_PASSWORD:-naftoon_dev_pass}
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U naftoon_user -d naftoon"]
      interval: 10s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    container_name: naftoon-redis
    ports:
      - "6379:6379"
    volumes:
      - redisdata:/data
    command: redis-server --appendonly yes
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 5

  pgadmin:
    image: dpage/pgadmin4:latest
    container_name: naftoon-pgadmin
    environment:
      PGADMIN_DEFAULT_EMAIL: ${PGADMIN_EMAIL:-admin@naftoon.com}
      PGADMIN_DEFAULT_PASSWORD: ${PGADMIN_PASSWORD:-admin}
    ports:
      - "5050:80"
    depends_on:
      postgres:
        condition: service_healthy
    volumes:
      - pgadmin_data:/var/lib/pgadmin

volumes:
  pgdata:
  redisdata:
  pgadmin_data:
```

---

## 11. Environment Variables

```env
# .env.example

# === Application ===
NODE_ENV=development
PORT=3000
API_VERSION=v1
FRONTEND_URL=http://localhost:5173
ADMIN_URL=http://localhost:5174

# === Database ===
DATABASE_URL=postgresql://naftoon_user:naftoon_dev_pass@localhost:5432/naftoon
DB_PASSWORD=naftoon_dev_pass

# === Auth ===
JWT_SECRET=your-jwt-secret-min-32-chars
JWT_EXPIRES_IN=15m
REFRESH_TOKEN_SECRET=your-refresh-secret-min-32-chars
REFRESH_TOKEN_EXPIRES_IN=7d

# === CSRF ===
CSRF_SECRET=your-csrf-secret

# === Redis (Phase 5+) ===
REDIS_URL=redis://localhost:6379

# === File Storage ===
UPLOAD_DIR=./uploads
MAX_FILE_SIZE=10485760
# For production S3:
# S3_BUCKET=naftoon-media
# S3_REGION=me-south-1
# S3_ACCESS_KEY=...
# S3_SECRET_KEY=...

# === Email ===
SMTP_HOST=smtp.mailtrap.io
SMTP_PORT=587
SMTP_USER=your-mailtrap-user
SMTP_PASS=your-mailtrap-pass
EMAIL_FROM=noreply@naftoon.com
# For production:
# SENDGRID_API_KEY=...

# === Payment ===
ZARINPAL_MERCHANT_ID=your-zarinpal-merchant-id
ZARINPAL_SANDBOX=true
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# === Pricing APIs ===
PLATTS_API_KEY=
PLATTS_API_URL=
ARGUS_API_KEY=
ARGUS_API_URL=
PRICING_SYNC_INTERVAL=300

# === pgAdmin ===
PGADMIN_EMAIL=admin@naftoon.com
PGADMIN_PASSWORD=admin

# === Logging ===
LOG_LEVEL=debug
```

---

## 12. Phased Implementation Plan

---

### Phase 1: Foundation & Monorepo Setup ✅ COMPLETED
**Completed: 2026-02-27**

**Goal:** Monorepo structure, backend skeleton, database, Docker, core middleware, frontend migration.

#### Tasks:

**1.1 — Monorepo Initialization**
- [x] Create root `package.json` with npm workspaces: `["apps/*", "packages/*"]`
- [x] Create root `tsconfig.base.json` with shared compiler options
- [x] Create `.env.example` with all environment variables
- [x] Create `.gitignore` (node_modules, dist, .env, uploads, etc.)

**1.2 — Migrate Frontend to `apps/web/`**
- [x] Move current project files to `apps/web/`
- [x] Update `vite.config.ts` path aliases to work from new location
- [x] Add `tsconfig.json` extending root `tsconfig.base.json`
- [x] Update `package.json` name to `@naftoon/web`
- [x] Verify `npm run dev` works from root and from `apps/web/`

**1.3 — Backend Skeleton (`apps/api/`)**
- [x] Initialize `apps/api/` with TypeScript + Express
- [x] Install core dependencies:
  ```
  express, cors, helmet, morgan, winston, compression,
  express-rate-limit, cookie-parser, dotenv, zod,
  prisma, @prisma/client, bcrypt, jsonwebtoken,
  multer, dompurify, jsdom, node-cache, node-cron
  ```
- [x] Install dev dependencies:
  ```
  typescript, tsx, @types/express, @types/cors,
  @types/morgan, @types/bcrypt, @types/jsonwebtoken,
  @types/multer, @types/dompurify, @types/node,
  prisma (CLI)
  ```
- [x] Create `src/app.ts` — Express app with middleware chain:
  ```
  helmet → cors → compression → cookieParser → morgan →
  rateLimiter → routes → errorHandler
  ```
- [x] Create `src/config/env.ts` — Zod-validated environment variables
- [x] Create `src/config/database.ts` — Prisma client singleton
- [x] Create `src/config/cache.ts` — node-cache wrapper with interface (swap to Redis later)
- [x] Create `src/middleware/error.middleware.ts` — Global error handler with error codes
- [x] Create `src/middleware/validate.middleware.ts` — Generic Zod validation middleware
- [x] Create `src/middleware/rateLimit.middleware.ts` — Configurable rate limiter
- [x] Create `src/middleware/logger.middleware.ts` — Request logging
- [x] Create `src/shared/logger.ts` — Winston logger (file + console)
- [x] Create `src/shared/pagination.ts` — Pagination helper
- [x] Create `src/shared/slug.ts` — Slug generator (handle Persian characters)
- [x] Create `src/types/express.d.ts` — Extend Express Request type
- [x] Create `GET /api/v1/health` endpoint

**1.4 — Database Setup**
- [x] Create `prisma/schema.prisma` with full schema (Section 4)
- [ ] Run `npx prisma migrate dev --name init` *(requires Docker up)*
- [x] Create `prisma/seed.ts` with:
  - Default SUPER_ADMIN user
  - Sample products (5 per category)
  - Sample services (1 per category)
  - Sample articles (3 per category)
  - Sample FAQ items
  - Sample team members
  - Sample office locations
  - Sample pricing data
  - Default site settings
- [ ] Run seed: `npx prisma db seed` *(requires Docker up)*

**1.5 — Docker Environment**
- [x] Create `docker-compose.yml` (PostgreSQL + Redis + pgAdmin)
- [ ] Verify PostgreSQL accessible on `localhost:5432` *(requires `docker compose up`)*
- [ ] Verify pgAdmin accessible on `localhost:5050` *(requires `docker compose up`)*
- [ ] Connect pgAdmin to PostgreSQL *(requires `docker compose up`)*

**1.6 — Shared Package**
- [x] Create `packages/shared/` with shared types and constants
- [x] Export types for User, Article, Product, Service, Pricing, etc.
- [x] Export constants: Roles, Categories, Plans, Currencies
- [x] Export API response type wrappers

**1.7 — Frontend API Layer Setup**
- [x] Install in `apps/web/`: `axios`, `zustand`
- [x] Create `src/app/services/api.ts` — Axios instance with:
  - Base URL from env
  - Request interceptor (attach JWT from memory)
  - Response interceptor (401 → attempt refresh → retry or logout)
  - CSRF token handling
- [x] Create `src/app/store/auth.store.ts` — Zustand auth store skeleton
- [x] Create `src/app/store/ui.store.ts` — Zustand UI store (loading, toasts)

#### Deliverables:
- ✅ Monorepo with `apps/web`, `apps/api`, `packages/shared`
- ✅ Backend running on `localhost:3000` with `/api/v1/health`
- ⏳ Database created with tables and seed data *(pending `docker compose up` + `prisma migrate dev`)*
- ⏳ Docker services running *(pending `docker compose up -d`)*
- ✅ Frontend still works at `localhost:5173`

> **Note:** To finalize Phase 1 runtime, run: `docker compose up -d` → `npm run db:migrate` → `npm run db:seed`

---

### Phase 2: Authentication & User Management ✅ COMPLETED
**Completed: 2026-02-27**

**Goal:** Complete auth system with JWT, RBAC, email verification, password reset.

#### Tasks:

**2.1 — Auth Module (Backend)**
- [x] `auth.schema.ts` — Zod schemas (register, login, forgotPassword, resetPassword, changePassword, updateProfile)
- [x] `auth.service.ts` — register, login, refreshToken, logout, forgotPassword, resetPassword, verifyEmail, changePassword, getMe, updateMe
- [x] `auth.controller.ts` — HTTP handlers, httpOnly refresh cookie, CSRF cookie on login
- [x] `auth.routes.ts` — All auth routes with rate limiting

**2.2 — Auth Middleware**
- [x] `auth.middleware.ts` — authenticate(), optionalAuth()
- [x] `rbac.middleware.ts` — requireRole(), requireMinRole(), requireOwnerOrRole()
- [x] `csrf.middleware.ts` — Double Submit Cookie pattern, exempt auth endpoints

**2.3 — Users Module (Backend)**
- [x] `users.service.ts` — listUsers (paginated+filtered), getUserById, updateUser, deactivateUser
- [x] `users.controller.ts` — list, getById, update, deactivate handlers
- [x] `users.routes.ts` — Admin-protected routes (ADMIN+ required)
- [x] `users.schema.ts` — listUsersSchema, updateUserSchema, userIdSchema

**2.4 — Email Service**
- [x] `src/shared/email.ts` — Nodemailer (dev: jsonTransport/Mailtrap, prod: SMTP)
  - Email templates inline in auth.service.ts (verification, password reset)

**2.5 — Frontend Auth**
- [x] `LoginPage` — email/password form with React Hook Form + error handling
- [x] `RegisterPage` — registration with validation + confirm password
- [x] `ForgotPasswordPage` — success state, prevents email enumeration
- [x] `ResetPasswordPage` — token from URL query, success state
- [x] `auth.store.ts` — full Zustand store (login, register, logout, refreshSession, updateProfile)
- [x] `ProtectedRoute` — redirects to /login, preserves intended URL
- [x] `RoleGuard` — show/hide by role or minRole
- [x] `useAuth` hook — convenience wrapper (user, isAdmin, isEditor, etc.)
- [x] `routes.ts` — auth routes added, /pricing wrapped with ProtectedRoute
- [x] `App.tsx` — AuthInitializer runs refreshSession on mount

**2.6 — Admin Panel Setup**
- [x] `apps/admin/` initialized with Vite + React Admin v5
- [x] `authProvider.ts` — JWT login, role check (ADMIN+), refresh on reload
- [x] `dataProvider.ts` — REST data provider, auto Bearer token injection
- [x] Admin shell with AppBar
- [x] Users resource (list with search/filter, edit)

**2.7 — Docker Environment (Phase 2 Final Step)**
- [x] `docker-compose.yml` — PostgreSQL 16 + Redis 7 + pgAdmin 4 *(deprecated version field removed)*
- [x] `docker-compose.prod.yml` — Full production stack (API + Web + Admin + Nginx + PostgreSQL + Redis)
- [x] `apps/api/Dockerfile` — Multi-stage build (builder → production Node.js)
- [x] `apps/web/Dockerfile` — Vite build → Nginx static serve
- [x] `apps/admin/Dockerfile` — Vite build → Nginx static serve
- [x] `nginx/nginx.conf` — Reverse proxy (`/`, `/api/`, `/admin/`, `/uploads/`)
- [x] `.dockerignore` — Root ignore file for efficient Docker builds
- [x] Docker Desktop 29.2.1 installed + WSL2 installed
- [x] `docker compose up -d` — PostgreSQL + Redis + pgweb running *(pgweb replaces pgAdmin: lighter image, same functionality)*
- [x] `npm run db:migrate` — migrations applied against Docker PostgreSQL
- [x] `npm run db:seed` — seed data loaded (19 tables populated)

> **Note:** Docker is the primary and recommended setup. Direct PostgreSQL install is a fallback for local development only. All team members and production deployments should use Docker.

#### API Endpoints (Phase 2):
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/v1/auth/register` | Public | Register new user |
| POST | `/api/v1/auth/login` | Public | Login, returns JWT + sets cookie |
| POST | `/api/v1/auth/logout` | JWT | Clear refresh token |
| POST | `/api/v1/auth/refresh` | Cookie | Rotate refresh token |
| GET | `/api/v1/auth/me` | JWT | Get current user |
| PUT | `/api/v1/auth/me` | JWT | Update profile |
| POST | `/api/v1/auth/forgot-password` | Public | Send reset email |
| POST | `/api/v1/auth/reset-password` | Public | Reset with token |
| GET | `/api/v1/auth/verify-email` | Public | Verify email token |
| POST | `/api/v1/auth/change-password` | JWT | Change password |
| GET | `/api/v1/users` | ADMIN+ | List users (paginated) |
| GET | `/api/v1/users/:id` | ADMIN+ | Get user |
| PUT | `/api/v1/users/:id` | ADMIN+ | Update user |
| DELETE | `/api/v1/users/:id` | ADMIN+ | Deactivate user |

#### Deliverables:
- ✅ Users can register, verify email, login, logout
- ✅ JWT + refresh token flow with httpOnly cookie rotation
- ✅ Password reset via email working
- ✅ RBAC middleware protecting routes (SUPER_ADMIN > ADMIN > EDITOR > USER)
- ✅ Admin panel at `localhost:5174` with user management
- ✅ Frontend auth pages + protected routes
- ✅ Docker Compose with PostgreSQL + Redis + pgweb (pgweb replaces pgAdmin — lighter image, same UI)
- ✅ QUICKSTART.md developer guide

---

### Phase 3: Content Management — Articles (News & Media) ✅ COMPLETE
**Completed: 2026-02-27**
**Goal:** News & Media section fully dynamic with CMS workflow.

#### Tasks:

**3.1 — Articles Module (Backend)** — `apps/api/src/modules/articles/`
- [x] `articles.schema.ts` — Zod schemas: createArticle, updateArticle, changeStatus, listArticles, articleId, articleSlug
- [x] `articles.service.ts`:
  - `listArticles()` — pagination + filter by category/tag/status/search; public sees PUBLISHED only
  - `getArticleBySlug()` — increments viewCount on every view; 403 for exclusive without auth
  - `getArticleById()` — admin use (any status)
  - `createArticle()` — auto-generates unique slug from title; always starts as DRAFT
  - `updateArticle()` — EDITOR ownership check; slug regenerated if title changes
  - `changeArticleStatus()` — sets publishedAt when transitioning to PUBLISHED
  - `softDeleteArticle()` — sets deletedAt + status=ARCHIVED
  - `generateRSS()` — valid RSS 2.0 XML from last 20 published non-exclusive articles
- [x] `articles.controller.ts` — HTTP handlers for all article operations
- [x] `articles.routes.ts` — route order: `/rss` → `/` → `/slug/:slug` → `/:id` (prevents conflicts)
- [x] Content sanitization: DOMPurify (via jsdom) strips unsafe HTML before DB save

**3.2 — Media Module (Backend)** — `apps/api/src/modules/media/` + `apps/api/src/middleware/`
- [x] `upload.middleware.ts` — Multer: double validation (mime type + extension whitelist), 10MB limit, unique filenames
- [x] `media.service.ts`:
  - `uploadFile()` — saves to `uploads/` dir, creates MediaAsset DB record with URL
  - `uploadFiles()` — bulk version (up to 10 files)
  - `listMedia()` — paginated list with folder/mimeType/search filters
  - `getMediaById()` — single asset lookup
  - `updateMedia()` — update altText and folder metadata
  - `deleteMedia()` — removes file from disk (`fs.unlinkSync`) + deletes DB record
- [x] `media.controller.ts` — HTTP handlers
- [x] `media.routes.ts` — all routes require EDITOR+; DELETE requires ADMIN

**3.3 — Admin Panel: Articles & Media** — `apps/admin/src/resources/`
- [x] `articles/index.tsx`:
  - `ArticleList` — table with colored status badges, category filter dropdown, title search
  - `ArticleCreate` — form: title, category selector, HTML content textarea, excerpt, tags (comma input), exclusive toggle, scheduled date
  - `ArticleEdit` — same form pre-populated + status dropdown + read-only: slug, viewCount, publishedAt, createdAt
- [x] `media/index.tsx`:
  - `MediaList` — image preview (60×60), filename, mime type, file size (KB/MB formatter), folder, alt text, upload date
  - `MediaEdit` — edit altText and folder fields

**3.4 — Frontend: News & Media Pages** — `apps/web/src/app/`
- [x] `services/articles.service.ts` — `listArticles(params)` and `getArticleBySlug(slug)` API functions
- [x] `hooks/useArticles.ts`:
  - `useArticles(initialParams)` — fetches list with pagination; exposes `updateParams()` to filter without re-mounting
  - `useArticle(slug)` — fetches single article by slug with loading/error states
- [x] `components/features/articles/ArticleCard.tsx` — cover image (or 📰 placeholder), category label, Subscriber badge, title link, excerpt (line-clamp-3), published date, view count
- [x] `components/features/articles/CategoryFilter.tsx` — pill buttons: All / Industry News / Climate & Energy / Press Release / Articles / Speeches
- [x] `components/features/articles/ArticleDetail.tsx` — breadcrumb, category, title, meta (date + author + views), cover image, excerpt (italic blockquote), sanitized HTML content, tags, back link
- [x] `components/pages/NewsMediaPage.tsx` — converted from static Figma import to fully dynamic: category filter + search form + 3-column grid + skeleton loading + pagination
- [x] `routes.tsx` — added `/news/:slug` route → `ArticleDetailPage`
- [x] Loading skeletons with `animate-pulse` for both list and detail pages

**3.5 — RSS Feed**
- [x] `GET /api/v1/articles/rss` — valid RSS 2.0 XML, last 20 published non-exclusive articles, Content-Type: `application/rss+xml`

#### Deliverables:
- ✅ Articles CRUD fully working in admin panel (`localhost:5174` → Articles)
- ✅ Media upload and management in admin panel (`localhost:5174` → Media)
- ✅ `/news-media` page shows live articles from API with category filter and search
- ✅ `/news/:slug` article detail page with full content, author, tags
- ✅ Skeleton loading states while data fetches
- ✅ Exclusive articles return 403 for unauthenticated users
- ✅ View count increments on every article detail visit
- ✅ RSS feed at `/api/v1/articles/rss` (valid RSS 2.0 XML)
- ✅ All 3 builds passing: API (tsc), Web (Vite), Admin (Vite)
- ✅ 8 original static pages untouched (Home, About, Products, WhatWeDo, OurServices, OilGas, News, Pricing)

---

### Phase 4: Product & Service Catalog
**Goal:** Products and Services fully dynamic with all RFP features.

#### Tasks:

**4.1 — Products Module (Backend)**
- [ ] `products.schema.ts` — Zod schemas
- [ ] `products.service.ts`:
  - list(): pagination, filter by category/grade/certification/region, search
  - getBySlug(): with related pricing data
  - compare(): accept up to 4 product IDs, return side-by-side data
  - create/update/softDelete
  - trackDatasheetDownload(): increment counter or log
- [ ] `products.controller.ts`
- [ ] `products.routes.ts`

**4.2 — Services Module (Backend)**
- [ ] `services.schema.ts`
- [ ] `services.service.ts`:
  - list(): with case study count, testimonial count
  - getBySlug(): include case studies + testimonials
  - create/update/softDelete
  - Case study CRUD (nested under service)
- [ ] `services.controller.ts`
- [ ] `services.routes.ts`

**4.3 — Testimonials Module (Backend)**
- [ ] Full CRUD with service relation
- [ ] Sort order management

**4.4 — Admin Panel: Products & Services**
- [ ] Product List — table with category filter, active toggle
- [ ] Product Create/Edit:
  - Name, slug, category, grade
  - Rich description
  - Specifications (dynamic key-value pairs editor)
  - Certifications (multi-select/tags)
  - Packaging info (JSON editor or structured form)
  - Regional availability (multi-select)
  - Images (multi-upload with drag-to-reorder)
  - Datasheet + SDS upload
- [ ] Service List
- [ ] Service Create/Edit:
  - Name, slug, category
  - Description, service areas (map coordinate picker or JSON)
  - Process flow (step editor)
- [ ] Case Study management (inline within service edit)
- [ ] Testimonial management

**4.5 — Frontend: Products Page**
- [ ] Create `products.service.ts` — API client
- [ ] Create `useProducts` hook
- [ ] Create `ProductCard` component
- [ ] Create `ProductFilter` — category, grade, certification, region filters
- [ ] Create `ProductDetail` page — specs table, certifications, images gallery, datasheet download, "Request Quote" → inquiry form
- [ ] Create `ProductCompare` modal/page — side-by-side comparison (max 4)
- [ ] Update `ProductsPage` — dynamic listing with filters, pagination
- [ ] Add search functionality

**4.6 — Frontend: Services Pages**
- [ ] Create `services.service.ts` — API client
- [ ] Create `ServiceCard` component
- [ ] Create `ServiceDetail` page — description, process flow, case studies, testimonials
- [ ] Create `ServiceMap` component — interactive map with service areas (Leaflet + OpenStreetMap)
- [ ] Update `OurServicesPage` — dynamic listing
- [ ] Update `WhatWeDoPage` — dynamic content
- [ ] Service inquiry form integration

#### Deliverables:
- Products catalog with advanced filtering, search, comparison
- Product detail pages with specs, datasheets, "Request Quote"
- Services catalog with case studies, testimonials
- Interactive service area map
- All managed from admin panel

---

### Phase 5: Pricing Dashboard ✅ COMPLETED
**Completed: 2026-04-23**
**Goal:** Real-time pricing with charts, subscription gating, SSE updates.

#### Tasks:

**5.1 — Upgrade Cache to Redis**
- [x] Install `ioredis` in `apps/api`
- [x] Update `src/config/cache.ts` — swap node-cache for Redis client
- [x] Keep same interface so existing cache calls work unchanged
- [x] Test existing cached endpoints still work

**5.2 — Pricing Module (Backend)**
- [x] `pricing.schema.ts` — Zod schemas
- [x] Create adapter interface: `adapters/pricing.adapter.ts`
- [x] Create `adapters/mock.adapter.ts` — generates realistic random price data for dev
- [x] Create `adapters/platts.adapter.ts` — Platts API integration (implement when keys available)
- [x] Create `adapters/argus.adapter.ts` — Argus API integration
- [x] `pricing.service.ts`:
  - getLatest(): return latest price per productCode
    - Public: show 5 products, no change data
    - Subscriber: show all products with change %, all currencies
  - getHistory(): time-series data with interval aggregation (hourly/daily/weekly/monthly)
  - getChartData(): optimized for Recharts (labels, datasets)
  - syncPrices(): fetch from active adapters, normalize, deduplicate, store
  - manualEntry(): admin can manually add price points
  - exportCSV(): generate CSV for subscriber download
- [x] `pricing.controller.ts`
- [x] `pricing.routes.ts`
- [x] Price source management (CRUD for PriceSource model)

**5.3 — Scheduled Sync**
- [x] `pricing.cron.ts`:
  - node-cron job running every N seconds (configurable via PriceSource.syncInterval)
  - For each active source: fetch → normalize → store → update cache → publish SSE event
  - Error handling: log failures, update PriceSource.lastError
  - Don't run in development unless explicitly enabled

**5.4 — SSE (Server-Sent Events)**
- [x] Create SSE endpoint `GET /api/v1/pricing/stream`
- [x] Subscriber-only (validate JWT)
- [x] On price sync: push new data to all connected clients via Redis pub/sub
- [x] Client reconnection handling (Last-Event-ID)
- [x] Connection timeout and cleanup

**5.5 — Frontend: Pricing Dashboard**
- [x] Create `pricing.service.ts` — API client + SSE connection
- [x] Create `usePricing` hook — manage price data, SSE updates
- [x] Create `pricing.store.ts` — Zustand store for pricing state
- [x] Create `PriceTable` component — sortable table with live prices, change indicators
- [x] Create `PriceChart` component — Recharts line/bar/area charts with date range selector
- [x] Create `CurrencyToggle` component — USD / EUR / IRR toggle
- [x] Create `PriceExport` component — download CSV button (subscriber)
- [x] Update `PricingPage`:
  - Public view: limited price table, CTA to subscribe for full access
  - Subscriber view: full table, charts, historical data, export
- [x] Add real-time update indicators (flash on price change)
- [x] Add loading and empty states

**5.6 — Admin: Pricing Management**
- [x] Price source management (add/edit/toggle providers)
- [x] Manual price entry form
- [x] Sync status dashboard (last sync time, errors, data freshness)
- [x] API key management (masked display, update)

#### Deliverables:
- ✅ Live pricing dashboard with charts
- ✅ Real-time SSE updates for subscribers
- ✅ Currency toggle
- ✅ Historical data with date range
- ✅ CSV export
- ✅ Admin can manage price sources and enter manual prices
- ✅ Free vs subscriber access gating working

---

### Phase 6: Subscriptions & Payments ✅ COMPLETED
**Completed: 2026-04-23**
**Goal:** Full subscription lifecycle with dual payment gateways.

#### Tasks:

**6.1 — Subscriptions Module (Backend)**
- [x] `subscriptions.schema.ts`
- [x] `subscriptions.service.ts`:
  - getPlans(): return available plans with pricing (from SiteSetting)
  - subscribe(): create Subscription (PENDING), initiate payment
  - activateSubscription(): on payment success, set ACTIVE, set dates
  - cancelSubscription(): set status to CANCELLED
  - expireOverdueSubscriptions(): cron job to expire past-due subscriptions
  - getMySubscription(): current user's active subscription
  - listSubscriptions(): admin paginated list
  - getSubscriptionById(): admin lookup
- [x] `subscriptions.controller.ts`
- [x] `subscriptions.routes.ts`
- [x] `subscriptions.cron.ts`: Daily midnight UTC expiry check

**6.2 — Payments Module (Backend)**
- [x] Create gateway interface: `gateways/payment.gateway.ts`
- [x] `gateways/mock.gateway.ts` — Mock payment (always succeeds for testing)
- [x] `gateways/zarinpal.gateway.ts` — Stub (implement when keys available)
- [x] `gateways/stripe.gateway.ts` — Stub (implement when keys available)
- [x] `payments.service.ts`:
  - initiatePayment(): select gateway, create Payment record, return redirect URL
  - verifyPayment(): gateway verification, update Payment, activate Subscription
  - getMyPaymentHistory(): user payment list
  - getPaymentById(): admin lookup
  - listPayments(): admin paginated list
- [x] `payments.controller.ts`
- [x] `payments.routes.ts`

**6.3 — Subscription Cron**
- [x] Daily job (midnight UTC): check subscriptions where endDate < now, set status=EXPIRED
- [ ] Send expiry warning emails (7 days before, 1 day before) — future enhancement
- [ ] Auto-renew if autoRenew=true and payment method available — future enhancement

**6.4 — Frontend: Subscription Flow**
- [x] Create `SubscriptionPage` — plan comparison with currency toggle (USD/IRR)
- [x] Create `PlanCard` component — plan details, features, price, CTA
- [x] Create `PaymentForm` component — mock payment UI
- [x] Create `PaymentPage` — mock payment gateway form
- [x] Create `PaymentCallbackPage` — success/failure handling, redirect to dashboard
- [x] Create `UserDashboardPage`:
  - Subscription status, plan details, expiry date
  - Payment history table with status badges
  - Cancel subscription button
  - Links to pricing/dashboard
- [x] Frontend routes: `/subscribe`, `/payment`, `/payment/callback`, `/dashboard`

**6.5 — Admin: Subscription Management**
- [x] Subscription list — table with user, plan, status, dates
- [x] Subscription edit — admin can change status/endDate to manually grant access
- [x] Registered in admin panel at `/subscriptions`

#### Deliverables:
- ✅ Users can subscribe to plans (MONTHLY/YEARLY/ENTERPRISE)
- ✅ Mock payment gateway (always succeeds)
- ✅ Full subscription lifecycle (PENDING → ACTIVE → EXPIRED/CANCELLED)
- ✅ User dashboard with subscription status + payment history
- ✅ Admin can list subscriptions and manually extend access
- ✅ Plan prices configurable from admin (via SiteSettings)
- ✅ Daily cron expires overdue subscriptions
- ✅ All builds pass (API, Web, Admin)

---

### Phase 7: Sales, Inquiries & Contact
**Goal:** Inquiry system with email notifications and admin management.

#### Tasks:

**7.1 — Inquiries Module (Backend)**
- [ ] `inquiries.schema.ts` — with strict validation (email format, phone format, message length)
- [ ] `inquiries.service.ts`:
  - submit(): validate, create inquiry, send notification emails (admin + submitter confirmation)
  - list(): pagination, filter by type/status/assignee
  - updateStatus(): change status, add internal note
  - assign(): assign to admin user
  - Rate limiting: max 5 inquiries per IP per hour
- [ ] `inquiries.controller.ts`
- [ ] `inquiries.routes.ts`

**7.2 — FAQ Module (Backend)**
- [ ] Full CRUD with category filtering
- [ ] Reorder endpoint (PATCH with array of {id, sortOrder})

**7.3 — Team Members Module (Backend)**
- [ ] Full CRUD with image upload
- [ ] Reorder endpoint

**7.4 — Office Locations Module (Backend)**
- [ ] Full CRUD with geocoordinates
- [ ] Return formatted for map display

**7.5 — Email Notifications**
- [ ] New inquiry → admin notification email
- [ ] Inquiry submitted → user confirmation email
- [ ] Inquiry status change → user notification
- [ ] Email templates: professional HTML templates

**7.6 — Frontend: Contact Page**
- [ ] Create `inquiries.service.ts` — API client
- [ ] Create `InquiryForm` component — reusable form:
  - Type selection (Sales, Service, General, Quote Request)
  - Optional product/service select (pre-fill from product/service page)
  - Name, email, phone, company, country, message
  - Client-side validation with React Hook Form + Zod
- [ ] Create `ContactPage` (or update existing):
  - Contact form
  - Office locations on interactive map (Leaflet)
  - Department contacts
  - FAQ accordion
- [ ] Add "Request Quote" button on ProductDetail → opens inquiry form with product pre-selected
- [ ] Add "Inquire" button on ServiceDetail → opens inquiry form with service pre-selected

**7.7 — Frontend: About Us Page**
- [ ] Create `team.service.ts`
- [ ] Create `TeamMemberCard` component
- [ ] Update `AboutUsPage` — dynamic team section, company info from CMS

**7.8 — Admin: Inquiry Management**
- [ ] Inquiry list — filter by type, status, assignee, date range
- [ ] Inquiry detail — full info, internal notes, status change, assign
- [ ] FAQ management — list, create, edit, delete, reorder
- [ ] Team management — list, create, edit, delete, reorder, photo upload
- [ ] Location management — list, create, edit, delete, map preview

#### Deliverables:
- Contact page with dynamic form, map, FAQ
- Product/Service inquiry integration
- Email notifications on inquiry
- Admin inquiry management with assignment
- Dynamic About Us page
- FAQ, team, locations managed from admin

---

### Phase 8: Admin Dashboard & Analytics
**Goal:** Comprehensive admin panel with analytics and site management.

#### Tasks:

**8.1 — Analytics Module (Backend)**
- [ ] `analytics.service.ts`:
  - getDashboard(): aggregate stats:
    - Total users, new this month
    - Active subscriptions, revenue this month
    - Total inquiries, pending count
    - Published articles, total products
  - getUserStats(): registration over time, active users
  - getSubscriptionStats(): MRR, churn rate, plan distribution
  - getInquiryStats(): by type, status, response time
  - getContentStats(): popular articles (by views), popular products
  - getPricingStats(): sync status per source, data freshness

**8.2 — Pages CMS Module (Backend)**
- [ ] `pages.service.ts`:
  - getBySlug(): return page content
  - update(): update content JSON + SEO fields
  - Content structure: JSON blocks (hero, text, image, CTA, etc.)
- [ ] `pages.controller.ts`
- [ ] `pages.routes.ts`

**8.3 — Settings Module (Backend)**
- [ ] `settings.service.ts`:
  - getByGroup(): return settings for a group
  - update(): validate and update
  - Groups: general, seo, email, pricing, payment, appearance
- [ ] `settings.controller.ts`
- [ ] `settings.routes.ts`

**8.4 — Audit Log**
- [ ] Create middleware that automatically logs CUD operations
- [ ] Admin can view audit log with filters

**8.5 — Admin Panel: Dashboard**
- [ ] Overview dashboard with cards (users, subscriptions, inquiries, revenue)
- [ ] Charts: user growth, subscription trend, inquiry breakdown (Recharts)
- [ ] Recent activity feed
- [ ] Quick actions (new article, sync pricing, etc.)

**8.6 — Admin Panel: Site Management**
- [ ] Pages editor — edit page content blocks, SEO fields per page
- [ ] Site settings — company info, logo, social links, default SEO
- [ ] Email settings — SMTP config, templates preview
- [ ] Media library — enhanced with folder management
- [ ] Audit log viewer

**8.7 — Frontend: Connect Remaining Pages**
- [ ] Update `HomePage` — dynamic hero, news snippets, pricing teaser, product highlights from API
- [ ] Update `OilGasPage` — dynamic content from CMS
- [ ] Add SEO meta tags to all pages

#### Deliverables:
- Admin dashboard with analytics
- CMS page editor
- Site settings management
- Audit logging
- All frontend pages connected to API
- Complete admin panel

---

### Phase 9: Polish, Testing & Optimization
**Goal:** Production-quality code, performance, SEO, testing. | **Status: ✅ COMPLETE**

#### Completed Tasks:

**9.1 — Frontend Polish** ✅
- [x] Responsive Figma pages — CSS transform scaler for 1440px designs on all viewport sizes
- [x] Loading skeletons on dynamic content — UserDashboard, Subscription, Pricing pages
- [x] Error boundary with fallback UI — catches render crashes, shows branded error page
- [x] 404 page — NotFoundPage component with dark Naftoon theme, catch-all route
- [x] Toast notifications — Sonner wired in (hardcoded dark theme, mounted in App.tsx)
- [x] Code splitting — all pages already lazy loaded (verified with build)

**9.2 — SEO** ✅
- [x] Meta tags on all 10 public pages — `<title>`, `<meta name="description">`, OG tags via react-helmet-async
- [x] SEOHead reusable component with Twitter Card tags
- [x] Static `sitemap.xml` — all 9 public routes with priorities
- [x] Static `robots.txt` — allow all, disallow protected routes
- [x] Canonical URLs — optional prop in SEOHead component

**9.3 — Backend Hardening** ✅
- [x] API documentation — Swagger UI at `/api/v1/docs` (dev/staging only)
- [x] swagger-jsdoc + swagger-ui-express installed and configured
- [x] @openapi JSDoc comments on 22+ endpoints across 3 routes:
  - Auth (10 endpoints): register, login, refresh, forgot-password, reset-password, verify-email, logout, me (GET), me (PUT), change-password
  - Subscriptions (7 endpoints): plans, GET /, POST /, DELETE /, admin list, admin detail
  - Inquiries (5 endpoints): POST /, GET (admin), GET by ID (admin), PATCH status, PATCH assign
- [x] Rate limiting rules — already configured (100/min general, 10/min auth, 5/hour inquiries, 200/min admin)
- [x] CSRF protection — double-submit cookie pattern, test bypass added

**9.4 — Testing** ✅
- [x] Backend test suite — Vitest + supertest configured
- [x] Integration tests for critical paths:
  - Auth flow (register → login → password reset) — `auth.test.ts` (3 tests)
  - Inquiry submission + validation — `inquiries.test.ts` (2 tests)
  - Subscription flow (plans → subscribe flow) — `subscriptions.test.ts` (3 tests)
  - Analytics access control (admin-only) — `analytics.test.ts` (4 tests)
- [x] Test scripts — `npm run test` and `npm run test:watch` in apps/api
- [x] Root test script — `npm run test:api` from repo root

**9.5 — Performance** ✅
- [x] Backend response compression — already in middleware (compression library)
- [x] Code splitting — all pages lazy loaded (verified with Vite build)
- [x] Frontend build optimized — 377.3 KB index.js (gzip 124.2 KB)

#### Deliverables:
- ✅ All pages responsive and polished (Figma scaler + SEO + error boundary)
- ✅ SEO optimized (meta tags, sitemap, robots.txt, all 10 pages tagged)
- ✅ API documented (Swagger UI with 22+ endpoints)
- ✅ Integration tests passing (4 test files, 12 tests)
- ✅ Error handling robust (404 page, error boundary, toast notifications)

---

### Phase 10: Deployment & Go-Live
**Goal:** Production deployment on client server.

#### Tasks:

**10.1 — Production Docker**
- [x] `apps/api/Dockerfile` — multi-stage build (builder → production Node.js alpine)
- [x] `apps/web/Dockerfile` — Vite build → Nginx static serve
- [x] `apps/admin/Dockerfile` — Vite build → Nginx static serve
- [x] `nginx/nginx.conf` — Reverse proxy with rate limiting, gzip, SPA fallback
- [x] `docker-compose.prod.yml` — Full production stack:
  - API service (Node.js, no exposed port)
  - Web service (Nginx static)
  - Admin service (Nginx static)
  - PostgreSQL 16 (internal network only)
  - Redis 7 (password-protected)
  - Nginx reverse proxy (port 80/443)
- [ ] SSL/TLS setup with Let's Encrypt *(Phase 10.2)*

**10.2 — Nginx Configuration**
```nginx
# Key routing:
/                → apps/web (public frontend)
/admin           → apps/admin (admin panel)
/api/v1          → apps/api (backend)
/uploads         → static file serving
```
- [ ] SSL/TLS with Let's Encrypt (certbot)
- [ ] HTTP → HTTPS redirect
- [ ] Gzip compression
- [ ] Static asset caching headers
- [ ] Security headers

**10.3 — Database Production**
- [ ] PostgreSQL configuration tuning (shared_buffers, work_mem)
- [ ] Connection pooling (PgBouncer or Prisma connection pool)
- [ ] Automated daily backups (pg_dump cron → S3)
- [ ] Point-in-time recovery configuration

**10.4 — Application Production**
- [ ] PM2 for Node.js process management (or Docker restart policy)
- [ ] Environment variables via `.env.production` (not in repo)
- [ ] Winston logging to files with rotation
- [ ] Health check monitoring
- [ ] Uptime monitoring (UptimeRobot or similar)

**10.5 — CI/CD**
- [ ] GitHub Actions workflow:
  - On push to `main`: lint → test → build → deploy
  - On PR: lint → test → build (verify)
- [ ] Docker image build + push to registry
- [ ] Automated database migration on deploy
- [ ] Rollback strategy

**10.6 — DNS & Domain**
- [ ] Domain configuration (A/CNAME records)
- [ ] SSL certificate auto-renewal
- [ ] www → non-www redirect (or vice versa)

**10.7 — Final Verification**
- [ ] Smoke test all critical flows on production
- [ ] Load test (basic) — verify handles expected concurrent users
- [ ] Security scan (OWASP ZAP or similar)
- [ ] Backup restoration test
- [ ] Monitor error logs for 48 hours post-deploy

#### Deliverables:
- Website live on production domain
- SSL active
- CI/CD pipeline working
- Backups configured
- Monitoring active

---

## 13. Dependency List (Backend — `apps/api`)

### Production
```json
{
  "express": "^4.21",
  "cors": "^2.8",
  "helmet": "^8.0",
  "compression": "^1.7",
  "cookie-parser": "^1.4",
  "morgan": "^1.10",
  "winston": "^3.17",
  "dotenv": "^16.4",
  "zod": "^3.24",
  "@prisma/client": "^6.3",
  "bcrypt": "^5.1",
  "jsonwebtoken": "^9.0",
  "multer": "^1.4",
  "dompurify": "^3.2",
  "jsdom": "^26.0",
  "node-cache": "^5.1",
  "node-cron": "^3.0",
  "nodemailer": "^6.9",
  "slugify": "^1.6",
  "uuid": "^11.0",
  "ioredis": "^5.4",
  "swagger-jsdoc": "^6.2",
  "swagger-ui-express": "^5.0",
  "express-rate-limit": "^7.5",
  "axios": "^1.7"
}
```

### Development
```json
{
  "typescript": "^5.7",
  "tsx": "^4.19",
  "prisma": "^6.3",
  "@types/express": "^5.0",
  "@types/cors": "^2.8",
  "@types/compression": "^1.7",
  "@types/cookie-parser": "^1.4",
  "@types/morgan": "^1.9",
  "@types/bcrypt": "^5.0",
  "@types/jsonwebtoken": "^9.0",
  "@types/multer": "^1.4",
  "@types/dompurify": "^3.2",
  "@types/node": "^22.0",
  "@types/node-cron": "^3.0",
  "@types/nodemailer": "^6.4",
  "@types/uuid": "^10.0",
  "@types/swagger-jsdoc": "^6.0",
  "@types/swagger-ui-express": "^4.1"
}
```

---

## 14. Key Decisions Summary

| Decision | Choice | Why |
|----------|--------|-----|
| Monorepo tool | npm workspaces | Simplest, no extra dependency |
| Backend framework | Express.js | Requirement, most ecosystem support |
| ORM | Prisma | Type-safe, migration management, great DX |
| Validation | Zod (from Day 1) | Type inference, composable, works with Prisma |
| Auth | JWT + httpOnly refresh cookie | Secure, stateless access token |
| Admin panel | React Admin | Rapid CRUD development, mature library |
| Cache | node-cache → Redis | Progressive complexity |
| Real-time | SSE (not WebSocket) | One-way data (server→client), simpler, auto-reconnect |
| Payment | Adapter pattern | Swap gateways without code changes |
| Pricing | Adapter pattern | Multiple providers, mockable for dev |
| File storage | Local → S3 | Single interface, swap in production |
| API versioning | URL-based (`/api/v1/`) | Explicit, easy to deprecate |
| Soft delete | `deletedAt` field | Recoverable content, audit trail |
| Rich text | Sanitize on save (DOMPurify) | Prevent stored XSS |
| Slug | slugify with Persian support | SEO-friendly URLs |
| Search | PostgreSQL full-text search | No extra service needed at this scale |
| i18n | Deferred (post-launch) | English first, add Persian later |
