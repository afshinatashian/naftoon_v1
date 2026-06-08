import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { FormField } from '@/components/ui/form-field';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { TiptapEditor } from '@/components/editor/tiptap-editor';
import { useCreateArticle } from './api';
import { ARTICLE_CATEGORIES, type ArticleCategory } from './types';
import { toast } from 'sonner';

export function ArticleCreateRoute() {
  const navigate = useNavigate();
  const create = useCreateArticle();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ArticleCategory>('ARTICLES');
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');
  const [titleError, setTitleError] = useState<string | null>(null);
  const [contentError, setContentError] = useState<string | null>(null);

  const onSave = async () => {
    setTitleError(null);
    setContentError(null);
    if (title.trim().length < 3) {
      setTitleError('Title needs at least 3 characters');
      return;
    }
    const html = content.trim();
    const plain = html.replace(/<[^>]+>/g, '').trim();
    if (!plain) {
      setContentError('Add some content before saving');
      return;
    }
    try {
      const article = await create.mutateAsync({
        title: title.trim(),
        category,
        excerpt: excerpt.trim() || undefined,
        content: html,
      });
      toast.success('Draft saved');
      navigate(`/articles/${article.id}`, { replace: true });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to create article');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in pb-24">
      <header className="space-y-1">
        <Button variant="ghost" size="sm" asChild className="-ml-2 text-muted-foreground">
          <Link to="/articles"><ArrowLeft /> Back to articles</Link>
        </Button>
        <h2 className="text-2xl font-semibold tracking-tight">New article</h2>
        <p className="text-sm text-muted-foreground">
          Start with the essentials. You'll get SEO, scheduling, and media options after creating.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-5">
          <FormField label="Title" htmlFor="title" required error={titleError ?? undefined} hint="Keep it clear and descriptive — under 60 characters works best.">
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Your article headline…"
              className="text-base h-11"
              maxLength={500}
            />
          </FormField>

          <FormField label="Content" required error={contentError ?? undefined}>
            <TiptapEditor value={content} onChange={setContent} placeholder="Start writing your article…" minHeight={420} />
          </FormField>
        </div>

        <aside className="space-y-5">
          <FormField label="Category" required hint="Determines where this article appears on the site.">
            <Select value={category} onValueChange={(v) => setCategory(v as ArticleCategory)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {ARTICLE_CATEGORIES.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </FormField>

          <FormField label="Excerpt" hint="A short summary shown in lists and search results. (Optional)">
            <Textarea
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              placeholder="A one or two sentence summary…"
              rows={4}
              maxLength={1000}
            />
            <div className="text-right text-xs text-muted-foreground mt-1">{excerpt.length}/1000</div>
          </FormField>
        </aside>
      </div>

      <div className="fixed bottom-0 left-0 right-0 lg:left-64 border-t border-border bg-card/95 backdrop-blur z-30">
        <div className="mx-auto max-w-7xl flex items-center justify-between px-4 md:px-6 lg:px-8 py-3">
          <div className="text-sm text-muted-foreground">
            Will be created as <span className="text-foreground font-medium">Draft</span>.
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" asChild>
              <Link to="/articles">Cancel</Link>
            </Button>
            <Button onClick={onSave} disabled={create.isPending}>
              {create.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              {create.isPending ? 'Saving…' : 'Save draft'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
