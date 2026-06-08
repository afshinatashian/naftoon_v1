export type ServiceCategory =
  | 'SUPPLY_CHAIN_LOGISTICS'
  | 'TECHNICAL_CONSULTING'
  | 'REFINING_SOLUTIONS'
  | 'CUSTOM_FORMULATION'
  | 'QUALITY_TESTING'
  | 'SUSTAINABILITY';

export interface ServiceArea {
  name: string;
  lat: number;
  lng: number;
}

export interface ProcessStep {
  step: number;
  title: string;
  description: string;
}

export interface CaseStudy {
  id: number;
  title: string;
  description: string;
  results: string | null;
  imageUrl: string | null;
  clientName: string | null;
}

export interface Service {
  id: number;
  name: string;
  slug: string;
  description: string;
  shortDescription: string | null;
  category: ServiceCategory;
  serviceAreas: ServiceArea[] | null;
  processFlow: ProcessStep[] | null;
  caseStudies: CaseStudy[];
  isActive: boolean;
  createdAt: string;
}

export interface ServiceListItem {
  id: number;
  name: string;
  slug: string;
  shortDescription: string | null;
  category: ServiceCategory;
  _count: { caseStudies: number; testimonials: number };
}
