export interface PriceDataPoint {
  id: number;
  productCode: string;
  productName: string;
  price: number;
  prevPrice: number | null;
  currency: string;
  unit: string | null;
  source: string;
  isExclusive: boolean;
  timestamp: string;
}

export interface PriceChartData {
  labels: string[];
  datasets: Array<{
    label: string;
    data: number[];
  }>;
}

export interface PriceHistoryQuery {
  from?: string;
  to?: string;
  interval?: 'hourly' | 'daily' | 'weekly' | 'monthly';
  currency?: string;
}
