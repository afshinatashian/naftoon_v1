export type ArticleCategory =
  | 'CLIMATE_ENERGY'
  | 'SPEECHES'
  | 'ARTICLES'
  | 'PRESS_RELEASE'
  | 'INDUSTRY_NEWS';

export type ArticleStatus = 'DRAFT' | 'REVIEW' | 'PUBLISHED' | 'ARCHIVED';

export interface Article {
  id: number;
  title: string;
  slug: string;
  content: string;
  excerpt?: string | null;
  category: ArticleCategory;
  tags: string[];
  coverImageId?: number | null;
  coverImage?: { id: number; url: string; altText?: string | null } | null;
  isExclusive: boolean;
  status: ArticleStatus;
  publishedAt?: string | null;
  scheduledAt?: string | null;
  authorId?: number | null;
  author?: { id: number; firstName?: string | null; lastName?: string | null; email: string } | null;
  viewCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ArticleInput {
  title: string;
  content: string;
  excerpt?: string;
  category: ArticleCategory;
  tags?: string[];
  coverImageId?: number | null;
  isExclusive?: boolean;
  scheduledAt?: string | null;
}

export const ARTICLE_CATEGORIES: { value: ArticleCategory; label: string }[] = [
  { value: 'ARTICLES', label: 'Articles' },
  { value: 'CLIMATE_ENERGY', label: 'Climate & Energy' },
  { value: 'INDUSTRY_NEWS', label: 'Industry News' },
  { value: 'PRESS_RELEASE', label: 'Press Release' },
  { value: 'SPEECHES', label: 'Speeches' },
];

export function getCategoryLabel(c: ArticleCategory): string {
  return ARTICLE_CATEGORIES.find((x) => x.value === c)?.label ?? c;
}

export function authorName(a?: Article['author']): string {
  if (!a) return '—';
  const full = [a.firstName, a.lastName].filter(Boolean).join(' ');
  return full || a.email;
}
