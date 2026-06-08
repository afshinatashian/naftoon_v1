import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import path from 'path';
import { fileURLToPath } from 'url';
import swaggerUi from 'swagger-ui-express';

import { env } from './config/env.js';
import { logger } from './shared/logger.js';
import { errorHandler } from './middleware/error.middleware.js';
import { generalLimiter } from './middleware/rateLimit.middleware.js';
import { csrfProtection } from './middleware/csrf.middleware.js';
import { swaggerSpec } from './shared/swagger.js';
import authRoutes from './modules/auth/auth.routes.js';
import usersRoutes from './modules/users/users.routes.js';
import articlesRoutes from './modules/articles/articles.routes.js';
import mediaRoutes from './modules/media/media.routes.js';
import productsRoutes from './modules/products/products.routes.js';
import servicesRoutes from './modules/services/services.routes.js';
import testimonialsRoutes from './modules/testimonials/testimonials.routes.js';
import faqRoutes from './modules/faq/faq.routes.js';
import teamRoutes from './modules/team/team.routes.js';
import locationsRoutes from './modules/locations/locations.routes.js';
import pricingRoutes from './modules/pricing/pricing.routes.js';
import { startPricingCron } from './modules/pricing/pricing.cron.js';
import subscriptionsRoutes from './modules/subscriptions/subscriptions.routes.js';
import { startSubscriptionCron } from './modules/subscriptions/subscriptions.cron.js';
import paymentsRoutes from './modules/payments/payments.routes.js';
import inquiriesRoutes from './modules/inquiries/inquiries.routes.js';
import analyticsRoutes from './modules/analytics/analytics.routes.js';
import invoicesRoutes from './modules/invoices/invoices.routes.js';
import settingsRoutes from './modules/settings/settings.routes.js';

// ============================================================
// Express Application Setup
// ============================================================

const app = express();

// --- Static files (uploads) ---
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadDir = process.env['UPLOAD_DIR'] ?? path.join(__dirname, '..', 'uploads');
app.use('/uploads', express.static(uploadDir));

// --- Security ---
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }, // Allow cross-origin for uploaded assets
}));
app.use(cors({
  origin: [env.FRONTEND_URL, env.ADMIN_URL],
  credentials: true,  // Allow cookies (refresh token)
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
}));

// --- Parsing ---
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// --- Compression ---
app.use(compression());

// --- Logging ---
const morganFormat = env.NODE_ENV === 'production' ? 'combined' : 'dev';
app.use(morgan(morganFormat, {
  stream: { write: (message: string) => logger.http(message.trim()) },
}));

// --- Rate Limiting ---
app.use(`/api/${env.API_VERSION}`, generalLimiter);

// --- CSRF Protection ---
app.use(csrfProtection);

// ============================================================
// Routes
// ============================================================

const API_PREFIX = `/api/${env.API_VERSION}`;

/** Health check endpoint */
app.get(`${API_PREFIX}/health`, (_req, res) => {
  res.json({
    success: true,
    data: {
      status: 'healthy',
      version: '1.0.0',
      environment: env.NODE_ENV,
      timestamp: new Date().toISOString(),
    },
  });
});

// --- API Documentation (dev/staging only) ---
if (env.NODE_ENV !== 'production') {
  app.use(`${API_PREFIX}/docs`, swaggerUi.serve, swaggerUi.setup(swaggerSpec));
  app.get(`${API_PREFIX}/docs.json`, (_req, res) => res.json(swaggerSpec));
}

// --- Phase 2: Auth & Users ---
app.use(`${API_PREFIX}/auth`, authRoutes);
app.use(`${API_PREFIX}/users`, usersRoutes);

// --- Phase 3: Articles & Media ---
app.use(`${API_PREFIX}/articles`, articlesRoutes);
app.use(`${API_PREFIX}/media`, mediaRoutes);

// --- Phase 4: Products, Services & Company Data ---
app.use(`${API_PREFIX}/products`, productsRoutes);
app.use(`${API_PREFIX}/services`, servicesRoutes);
app.use(`${API_PREFIX}/testimonials`, testimonialsRoutes);
app.use(`${API_PREFIX}/faq`, faqRoutes);
app.use(`${API_PREFIX}/team`, teamRoutes);
app.use(`${API_PREFIX}/locations`, locationsRoutes);

// --- Phase 5: Pricing Dashboard ---
app.use(`${API_PREFIX}/pricing`, pricingRoutes);
startPricingCron();

// --- Phase 6: Subscriptions & Payments ---
app.use(`${API_PREFIX}/subscriptions`, subscriptionsRoutes);
app.use(`${API_PREFIX}/payments`, paymentsRoutes);
startSubscriptionCron();

// --- Phase 7: Inquiries & Contact ---
app.use(`${API_PREFIX}/inquiries`, inquiriesRoutes);

// --- Phase 8: Analytics & Invoices ---
app.use(`${API_PREFIX}/analytics`, analyticsRoutes);
app.use(`${API_PREFIX}/invoices`, invoicesRoutes);

// --- Site Settings (centralized config: branding, contact, social) ---
app.use(`${API_PREFIX}/settings`, settingsRoutes);

// --- Future Phases ---
// app.use(`${API_PREFIX}/pages`, pagesRoutes);
// app.use(`${API_PREFIX}/settings`, settingsRoutes);

// --- 404 handler for unknown API routes ---
app.use(`${API_PREFIX}/*`, (_req, res) => {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: 'API endpoint not found',
    },
  });
});

// --- Global error handler (must be last) ---
app.use(errorHandler);

// ============================================================
// Server Start
// ============================================================

const PORT = env.PORT;

app.listen(PORT, () => {
  logger.info(`Naftoon API server running on port ${PORT}`);
  logger.info(`Environment: ${env.NODE_ENV}`);
  logger.info(`Health check: http://localhost:${PORT}${API_PREFIX}/health`);
});

export default app;
