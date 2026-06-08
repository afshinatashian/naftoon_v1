export type ProductCategory = 'CRUDE_OIL' | 'PETROCHEMICALS' | 'LUBRICANTS' | 'FUELS' | 'SPECIALTIES';

export interface Product {
  id: number;
  name: string;
  slug: string;
  description: string;
  shortDescription: string | null;
  category: ProductCategory;
  grade: string | null;
  specifications: Record<string, string> | null;
  certifications: string[];
  packaging: { types: string[]; sizes: string[] } | null;
  regionalAvailability: string[];
  datasheetUrl: string | null;
  safetyDataSheet: string | null;
  images: string[];
  isActive: boolean;
  createdAt: string;
}

export interface ProductListItem {
  id: number;
  name: string;
  slug: string;
  shortDescription: string | null;
  category: ProductCategory;
  grade: string | null;
  certifications: string[];
  images: string[];
}

export interface ProductFilters {
  category?: ProductCategory;
  grade?: string;
  certification?: string;
  region?: string;
  search?: string;
}
