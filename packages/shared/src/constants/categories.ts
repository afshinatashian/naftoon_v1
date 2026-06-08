import type { ProductCategory } from '../types/product.types.js';
import type { ServiceCategory } from '../types/service.types.js';
import type { ArticleCategory } from '../types/article.types.js';

export const PRODUCT_CATEGORIES: Record<ProductCategory, string> = {
  CRUDE_OIL: 'Crude Oil',
  PETROCHEMICALS: 'Petrochemicals',
  LUBRICANTS: 'Lubricants',
  FUELS: 'Fuels',
  SPECIALTIES: 'Specialties',
};

export const SERVICE_CATEGORIES: Record<ServiceCategory, string> = {
  SUPPLY_CHAIN_LOGISTICS: 'Supply Chain & Logistics',
  TECHNICAL_CONSULTING: 'Technical Consulting',
  REFINING_SOLUTIONS: 'Refining Solutions',
  CUSTOM_FORMULATION: 'Custom Formulation',
  QUALITY_TESTING: 'Quality Testing',
  SUSTAINABILITY: 'Sustainability Services',
};

export const ARTICLE_CATEGORIES: Record<ArticleCategory, string> = {
  CLIMATE_ENERGY: 'Climate & Energy',
  SPEECHES: 'Speeches',
  ARTICLES: 'Articles',
  PRESS_RELEASE: 'Press Release',
  INDUSTRY_NEWS: 'Industry News',
};
