import { prisma } from '../../../config/database.js';
import { PricingAdapter, PriceRecord } from './pricing.adapter.js';

/**
 * Mock pricing adapter for development.
 * Generates realistic oil/gas prices with random ±0.5-1.5% walk.
 * If database has existing prices, applies walk to them.
 * Otherwise uses hardcoded benchmarks.
 */

const BASELINE_PRICES = [
  { productCode: 'BRENT', productName: 'Brent Crude', price: 82.50, unit: 'bbl', isExclusive: false },
  { productCode: 'WTI', productName: 'WTI Crude', price: 78.30, unit: 'bbl', isExclusive: false },
  { productCode: 'NAPHTHA', productName: 'Naphtha', price: 650.00, unit: 'MT', isExclusive: false },
  { productCode: 'GASOIL', productName: 'Gasoil 0.1%', price: 720.00, unit: 'MT', isExclusive: false },
  { productCode: 'FUELOIL', productName: 'Fuel Oil 380 CST', price: 430.00, unit: 'MT', isExclusive: false },
  { productCode: 'LSFO', productName: 'LSFO 0.5%', price: 580.00, unit: 'MT', isExclusive: true },
  { productCode: 'BASE_OIL', productName: 'Base Oil SN150', price: 950.00, unit: 'MT', isExclusive: true },
];

export const mockAdapter: PricingAdapter = {
  name: 'mock',

  async fetchPrices(): Promise<PriceRecord[]> {
    const now = new Date();
    const prices: PriceRecord[] = [];

    for (const baseline of BASELINE_PRICES) {
      // Fetch latest price from DB for this product code
      const latestPrice = await prisma.priceData.findFirst({
        where: { productCode: baseline.productCode },
        orderBy: { timestamp: 'desc' },
        take: 1,
      });

      // Determine previous price
      const prevPrice = latestPrice ? parseFloat(latestPrice.price.toString()) : baseline.price;

      // Apply random walk: ±0.5-1.5%
      const change = (Math.random() - 0.5) * 2 * 0.015; // ±1.5%
      const newPrice = prevPrice * (1 + change);

      prices.push({
        productCode: baseline.productCode,
        productName: baseline.productName,
        price: parseFloat(newPrice.toFixed(2)),
        prevPrice: parseFloat(prevPrice.toFixed(2)),
        currency: 'USD',
        unit: baseline.unit,
        source: 'mock',
        isExclusive: baseline.isExclusive,
        timestamp: now,
      });
    }

    return prices;
  },
};
