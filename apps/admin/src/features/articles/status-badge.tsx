import { Badge } from '@/components/ui/badge';
import { Circle } from 'lucide-react';

export type ArticleStatus = 'DRAFT' | 'REVIEW' | 'PUBLISHED' | 'ARCHIVED';

const STATUS_META: Record<ArticleStatus, { label: string; variant: 'secondary' | 'warning' | 'success' | 'outline'; dot: string }> = {
  DRAFT: { label: 'Draft', variant: 'secondary', dot: 'bg-muted-foreground' },
  REVIEW: { label: 'In Review', variant: 'warning', dot: 'bg-amber-500' },
  PUBLISHED: { label: 'Published', variant: 'success', dot: 'bg-emerald-500' },
  ARCHIVED: { label: 'Archived', variant: 'outline', dot: 'bg-muted-foreground/50' },
};

export function ArticleStatusBadge({ status }: { status: ArticleStatus }) {
  const meta = STATUS_META[status] ?? STATUS_META.DRAFT;
  return (
    <Badge variant={meta.variant} className="gap-1.5">
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
      {meta.label}
    </Badge>
  );
}

export const ARTICLE_STATUS_OPTIONS: { value: ArticleStatus; label: string; description: string }[] = [
  { value: 'DRAFT', label: 'Draft', description: 'Only visible to editors' },
  { value: 'REVIEW', label: 'In Review', description: 'Ready for approval' },
  { value: 'PUBLISHED', label: 'Published', description: 'Live on the site' },
  { value: 'ARCHIVED', label: 'Archived', description: 'Hidden from the site' },
];
