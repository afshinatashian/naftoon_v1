import Redis from 'ioredis';
import { env } from './env.js';
import { logger } from '../shared/logger.js';

/**
 * Redis client singleton for Phase 5+ infrastructure.
 * Used for:
 * - Pricing data caching (with fast invalidation)
 * - SSE broadcast coordination (future: pub/sub with multiple processes)
 * - Session/token caching (future phases)
 */

const redisOptions = {
  lazyConnect: true,
  retryStrategy: (times: number) => Math.min(times * 50, 2000),
  maxRetriesPerRequest: 3,
};

export const redis = env.REDIS_URL
  ? new Redis(env.REDIS_URL, redisOptions)
  : new Redis({ host: 'localhost', port: 6379, ...redisOptions });

redis.on('error', (err) => {
  logger.error('Redis connection error:', err);
});

redis.on('connect', () => {
  logger.info(`Redis connected to ${env.REDIS_URL ?? 'localhost:6379'}`);
});

redis.on('reconnecting', () => {
  logger.warn('Redis reconnecting...');
});

// Attempt to connect on module load
redis.connect().catch((err) => {
  logger.warn('Redis connection failed on startup (will retry on first use):', err.message);
});
