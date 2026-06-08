import cron from 'node-cron';
import * as subscriptionService from './subscriptions.service.js';
import { logger } from '../../shared/logger.js';

export function startSubscriptionCron() {
  // Run daily at midnight UTC
  cron.schedule('0 0 * * *', async () => {
    try {
      logger.info('Starting subscription expiry check cron...');
      const expiredCount = await subscriptionService.expireOverdueSubscriptions();
      logger.info(`Expired ${expiredCount} overdue subscriptions`);
    } catch (error) {
      logger.error('Error in subscription expiry cron:', error);
    }
  });

  logger.info('Subscription expiry cron started (runs daily at midnight UTC)');
}
