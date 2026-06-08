/**
 * Pricing adapter interface.
 * Defines the contract for pluggable price data sources (mock, Platts, Argus, etc.)
 */

export interface PriceRecord {
  productCode: string;
  productName: string;
  price: number;
  prevPrice?: number;
  currency: string;
  unit?: string;
  source: string;
  isExclusive: boolean;
  timestamp: Date;
}

export interface PricingAdapter {
  name: string;
  fetchPrices(): Promise<PriceRecord[]>;
}
