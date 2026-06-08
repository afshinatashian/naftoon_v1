export type ArticleStatus = 'DRAFT' | 'REVIEW' | 'PUBLISHED' | 'ARCHIVED';
export type ArticleCategory = 'CLIMATE_ENERGY' | 'SPEECHES' | 'ARTICLES' | 'PRESS_RELEASE' | 'INDUSTRY_NEWS';

export interface Article {
  id: number;
  title: string;
  slug: string;
  content: string;
  excerpt: string | null;
  category: ArticleCategory;
  tags: string[];
  coverImage: { id: number; url: string; altText: string | null } | null;
  isExclusive: boolean;
  status: ArticleStatus;
  publishedAt: string | null;
  author: { id: number; firstName: string | null; lastName: string | null } | null;
  viewCount: number;
  createdAt: string;
}

export interface ArticleListItem {
  id: number;
  title: string;
  slug: string;
  excerpt: string | null;
  category: ArticleCategory;
  tags: string[];
  coverImage: { url: string; altText: string | null } | null;
  isExclusive: boolean;
  publishedAt: string | null;
  author: { firstName: string | null; lastName: string | null } | null;
}

export interface ArticleFilters {
  category?: ArticleCategory;
  tag?: string;
  search?: string;
  status?: ArticleStatus;
}
