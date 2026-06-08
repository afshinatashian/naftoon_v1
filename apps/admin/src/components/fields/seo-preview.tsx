import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

interface SeoPreviewProps {
  title: string;
  slug?: string;
  excerpt?: string;
  siteName?: string;
}

export function SeoPreview({ title, slug, excerpt, siteName = 'naftoon.com' }: SeoPreviewProps) {
  const displayTitle = (title || 'Your article title').slice(0, 60);
  const displayDesc = (excerpt || 'Your article excerpt will appear here. Keep it descriptive and around 155 characters for the best SEO results.').slice(0, 160);
  const displayUrl = `https://${siteName}/articles/${slug || 'your-slug'}`;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">Search preview</CardTitle>
        <CardDescription>How this article will appear in Google search results.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border border-border bg-card p-4 font-sans">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <div className="h-5 w-5 rounded-full bg-primary/10 flex items-center justify-center text-[10px] font-semibold text-primary">N</div>
            <span>{siteName}</span>
            <span className="text-muted-foreground/60">›</span>
            <span>articles</span>
          </div>
          <div className="text-xs text-muted-foreground/80 mt-1 truncate">{displayUrl}</div>
          <h4 className="mt-1.5 text-lg font-medium leading-snug text-[#1a0dab] dark:text-blue-400 hover:underline cursor-pointer">
            {displayTitle}
          </h4>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground line-clamp-2">{displayDesc}</p>
        </div>

        <div className="mt-4 grid gap-2 text-xs">
          <MeterRow label="Title length" current={title.length} ideal={[40, 60]} max={70} />
          <MeterRow label="Excerpt length" current={excerpt?.length ?? 0} ideal={[120, 160]} max={200} />
        </div>
      </CardContent>
    </Card>
  );
}

function MeterRow({ label, current, ideal, max }: { label: string; current: number; ideal: [number, number]; max: number }) {
  const pct = Math.min(100, (current / max) * 100);
  const inRange = current >= ideal[0] && current <= ideal[1];
  const color = current === 0 ? 'bg-muted-foreground/30' : inRange ? 'bg-emerald-500' : current > ideal[1] ? 'bg-amber-500' : 'bg-blue-500';
  return (
    <div className="space-y-1">
      <div className="flex justify-between">
        <span className="text-muted-foreground">{label}</span>
        <span className={inRange ? 'text-emerald-600 dark:text-emerald-400 font-medium' : 'text-muted-foreground'}>
          {current} chars · ideal {ideal[0]}–{ideal[1]}
        </span>
      </div>
      <div className="h-1 w-full rounded-full bg-muted overflow-hidden">
        <div className={`h-full ${color} transition-all`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
