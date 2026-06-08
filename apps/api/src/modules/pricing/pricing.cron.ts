import cron from 'node-cron';
import { logger } from '../../shared/logger.js';
import * as pricingService from './pricing.service.js';
import { mockAdapter } from './adapters/mock.adapter.js';

/**
 * Pricing cron jobs.
 * Scheduled tasks for price synchronization and data maintenance.
 */

export function startPricingCron() {
  // Sync prices every 5 minutes (default PriceSource.syncInterval)
  cron.schedule('*/5 * * * *', async () => {
    try {
      const result = await pricingService.syncPrices(mockAdapter);
      logger.info(`Price sync complete: ${result.count} records updated`);
    } catch (err) {
      logger.error('Price sync failed:', err instanceof Error ? err.message : err);
    }
  });

  logger.info('Pricing cron started (sync every 5 minutes)');
}
