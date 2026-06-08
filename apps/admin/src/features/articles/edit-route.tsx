import { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft, Check, Loader2, AlertCircle, Cloud, Trash2, ExternalLink,
} from 'lucide-react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { FormField } from '@/components/ui/form-field';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { TiptapEditor } from '@/components/editor/tiptap-editor';
import { TagInput } from '@/components/fields/tag-input';
import { SeoPreview } from '@/components/fields/seo-preview';
import { FeaturedImageInput } from '@/components/fields/featured-image-input';
import { ArticleStatusBadge, ARTICLE_STATUS_OPTIONS } from './status-badge';
import { ARTICLE_CATEGORIES, type ArticleCategory, type ArticleInput, type ArticleStatus } from './types';
import { useArticle, useUpdateArticle, useChangeArticleStatus, useDeleteArticle } from './api';
import { useAutosave } from './use-autosave';
import { formatRelative } from '@/lib/utils';
import { toast } from 'sonner';

interface FormState {
  title: string;
  excerpt: string;
  content: string;
  category: ArticleCategory;
  tags: string[];
  coverImageId: number | null;
  isExclusive: boolean;
  scheduledAt: string | null;
}

function plainText(html: string) {
  return html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
}

function readingTime(html: string) {
  const words = plainText(html).split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.round(words / 220));
  return { words, minutes };
}

export function ArticleEditRoute() {
  const { id } = useParams();
  const articleId = Number(id);
  const navigate = useNavigate();
  const { data: article, isLoading, error } = useArticle(articleId || null);
  const update = useUpdateArticle(articleId);
  const statusMutation = useChangeArticleStatus(articleId);
  const deleteMutation = useDeleteArticle();

  const [form, setForm] = useState<FormState | null>(null);
  const [tab, setTab] = useState('content');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmPublish, setConfirmPublish] = useState(false);

  // Initialize form once article loads
  useEffect(() => {
    if (!article || form) return;
    setForm({
      title: article.title,
      excerpt: article.excerpt ?? '',
      content: article.content,
      category: article.category,
      tags: article.tags ?? [],
      coverImageId: article.coverImageId ?? null,
      isExclusive: article.isExclusive,
      scheduledAt: article.scheduledAt ?? null,
    });
  }, [article, form]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));
  };

  // Autosave: build a debounced payload from the form.
  const payload: ArticleInput | null = useMemo(() => {
    if (!form || !article) return null;
    if (form.title.trim().length < 3) return null;
    if (!plainText(form.content)) return null;
    return {
      title: form.title.trim(),
      content: form.content,
      excerpt: form.excerpt.trim() || undefined,
      category: form.category,
      tags: form.tags,
      coverImageId: form.coverImageId ?? undefined,
      isExclusive: form.isExclusive,
      scheduledAt: form.scheduledAt || undefined,
    };
  }, [form, article]);

  const { state: saveState, error: saveError, lastSavedAt } = useAutosave<ArticleInput | null>({
    value: payload,
    enabled: !!payload && !!article,
    onSave: async (v) => {
      if (!v) return;
      await update.mutateAsync(v);
    },
  });

  const onChangeStatus = async (newStatus: ArticleStatus) => {
    try {
      await statusMutation.mutateAsync(newStatus);
      toast.success(`Marked ${newStatus.toLowerCase().replace('_', ' ')}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to update status');
    }
  };

  const onDelete = async () => {
    try {
      await deleteMutation.mutateAsync(articleId);
      toast.success('Article deleted');
      navigate('/articles');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to delete');
      setConfirmDelete(false);
    }
  };

  if (!articleId || isNaN(articleId)) {
    return <NotFound />;
  }

  if (isLoading || !form) {
    return (
      <div className="flex items-center justify-center py-16 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading article…
      </div>
    );
  }

  if (error || !article) {
    return <NotFound message={error instanceof Error ? error.message : undefined} />;
  }

  const { words, minutes } = readingTime(form.content);

  return (
    <div className="space-y-6 animate-fade-in pb-24">
      {/* Top bar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1 min-w-0">
          <Button variant="ghost" size="sm" asChild className="-ml-2 text-muted-foreground">
            <Link to="/articles"><ArrowLeft /> Back to articles</Link>
          </Button>
          <div className="flex items-center gap-3 flex-wrap">
            <h2 className="text-xl font-semibold tracking-tight truncate max-w-2xl">{form.title || 'Untitled'}</h2>
            <ArticleStatusBadge status={article.status} />
          </div>
          <p className="text-xs text-muted-foreground">
            {words.toLocaleString()} words · {minutes} min read · Updated {formatRelative(article.updatedAt)}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <AutosaveIndicator state={saveState} error={saveError} lastSavedAt={lastSavedAt} />
          {article.status === 'PUBLISHED' && (
            <Button variant="outline" size="sm" asChild>
              <a href={`/articles/${article.slug}`} target="_blank" rel="noreferrer">
                <ExternalLink /> View on site
              </a>
            </Button>
          )}
          <Select value={article.status} onValueChange={(v) => onChangeStatus(v as ArticleStatus)}>
            <SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              {ARTICLE_STATUS_OPTIONS.map((s) => (
                <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {article.status !== 'PUBLISHED' && (
            <Button size="sm" onClick={() => setConfirmPublish(true)}>Publish</Button>
          )}
        </div>
      </div>

      {/* Title input — big, Notion-like */}
      <Input
        value={form.title}
        onChange={(e) => set('title', e.target.value)}
        placeholder="Article title…"
        className="text-2xl font-semibold h-auto py-3 border-0 shadow-none focus-visible:ring-0 px-0 bg-transparent"
        maxLength={500}
      />

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="content">Content</TabsTrigger>
          <TabsTrigger value="seo">SEO</TabsTrigger>
          <TabsTrigger value="media">Media</TabsTrigger>
          <TabsTrigger value="publishing">Publishing</TabsTrigger>
        </TabsList>

        {/* CONTENT */}
        <TabsContent value="content" className="space-y-5">
          <div className="grid gap-5 lg:grid-cols-[1fr_280px]">
            <FormField label="Body" hint="Drag & drop or paste images directly. Markdown shortcuts work too (e.g. # for heading).">
              <TiptapEditor value={form.content} onChange={(html) => set('content', html)} minHeight={480} />
            </FormField>

            <div className="space-y-5">
              <FormField label="Category" required>
                <Select value={form.category} onValueChange={(v) => set('category', v as ArticleCategory)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {ARTICLE_CATEGORIES.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </FormField>

              <FormField label="Tags" hint="Press Enter to add. These help with discovery.">
                <TagInput value={form.tags} onChange={(t) => set('tags', t)} />
              </FormField>

              <FormField label="Excerpt" hint="A short summary used in lists and previews.">
                <Textarea
                  value={form.excerpt}
                  onChange={(e) => set('excerpt', e.target.value)}
                  placeholder="A short summary of the article…"
                  rows={5}
                  maxLength={1000}
                />
                <div className="text-right text-xs text-muted-foreground mt-1">{form.excerpt.length}/1000</div>
              </FormField>
            </div>
          </div>
        </TabsContent>

        {/* SEO */}
        <TabsContent value="seo" className="space-y-5">
          <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">URL & metadata</CardTitle>
                <CardDescription>How this article is identified on the web.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <FormField label="URL slug" hint="Automatically derived from the title. Change the title to update.">
                  <div className="flex items-center rounded-md border border-input bg-muted/40 px-3 py-2 text-sm font-mono text-muted-foreground">
                    <span className="text-muted-foreground/70">/articles/</span>
                    <span className="text-foreground truncate">{article.slug}</span>
                  </div>
                </FormField>
                <FormField label="Excerpt / meta description" hint="Aim for 120–160 characters.">
                  <Textarea
                    value={form.excerpt}
                    onChange={(e) => set('excerpt', e.target.value)}
                    placeholder="Describe this article in one or two clear sentences…"
                    rows={4}
                    maxLength={1000}
                  />
                </FormField>
              </CardContent>
            </Card>
            <SeoPreview title={form.title} slug={article.slug} excerpt={form.excerpt} />
          </div>
        </TabsContent>

        {/* MEDIA */}
        <TabsContent value="media" className="space-y-5">
          <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
            <FormField label="Featured image" hint="Used as the hero on the article page and in social previews.">
              <FeaturedImageInput
                value={form.coverImageId}
                initialUrl={article.coverImage?.url}
                onChange={(mediaId) => set('coverImageId', mediaId)}
              />
            </FormField>
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Tips for a strong hero image</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li>• Use 1600×900 or larger for crisp displays</li>
                  <li>• Prefer JPG/WebP for photographs</li>
                  <li>• Compress to under 500KB when possible</li>
                  <li>• Keep important content centered (edges may be cropped)</li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* PUBLISHING */}
        <TabsContent value="publishing" className="space-y-5">
          <div className="grid gap-5 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Workflow</CardTitle>
                <CardDescription>Control where this article sits in your editorial pipeline.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField label="Status">
                  <Select value={article.status} onValueChange={(v) => onChangeStatus(v as ArticleStatus)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {ARTICLE_STATUS_OPTIONS.map((s) => (
                        <SelectItem key={s.value} value={s.value}>
                          <div className="flex flex-col">
                            <span>{s.label}</span>
                            <span className="text-xs text-muted-foreground">{s.description}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormField>

                <FormField label="Scheduled publish time" hint="Leave empty to publish immediately when set to Published.">
                  <Input
                    type="datetime-local"
                    value={form.scheduledAt ? new Date(form.scheduledAt).toISOString().slice(0, 16) : ''}
                    onChange={(e) => set('scheduledAt', e.target.value ? new Date(e.target.value).toISOString() : null)}
                  />
                </FormField>

                <div className="flex items-center justify-between rounded-md border border-border p-3">
                  <div>
                    <div className="text-sm font-medium">Subscribers only</div>
                    <div className="text-xs text-muted-foreground">Restrict access to active subscribers.</div>
                  </div>
                  <Switch checked={form.isExclusive} onCheckedChange={(v) => set('isExclusive', v)} />
                </div>
              </CardContent>
            </Card>

            <Card className="border-destructive/30">
              <CardHeader>
                <CardTitle className="text-sm text-destructive">Danger zone</CardTitle>
                <CardDescription>Permanent actions that can't be undone.</CardDescription>
              </CardHeader>
              <CardContent>
                <Button variant="destructive" onClick={() => setConfirmDelete(true)}>
                  <Trash2 /> Delete article
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Sticky save toolbar */}
      <div className="fixed bottom-0 left-0 right-0 lg:left-64 border-t border-border bg-card/95 backdrop-blur z-30">
        <div className="mx-auto max-w-7xl flex items-center justify-between px-4 md:px-6 lg:px-8 py-3">
          <AutosaveIndicator state={saveState} error={saveError} lastSavedAt={lastSavedAt} inline />
          <div className="flex items-center gap-2">
            <Button variant="outline" asChild>
              <Link to="/articles">Back to list</Link>
            </Button>
            {article.status !== 'PUBLISHED' && (
              <Button onClick={() => setConfirmPublish(true)}>Publish now</Button>
            )}
          </div>
        </div>
      </div>

      {/* Delete confirmation */}
      <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete article?</DialogTitle>
            <DialogDescription>
              "{form.title}" will be permanently removed. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmDelete(false)}>Cancel</Button>
            <Button variant="destructive" onClick={onDelete} disabled={deleteMutation.isPending}>
              {deleteMutation.isPending ? 'Deleting…' : 'Delete'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Publish confirmation */}
      <Dialog open={confirmPublish} onOpenChange={setConfirmPublish}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Publish article?</DialogTitle>
            <DialogDescription>
              This will make "{form.title}" visible on the public site immediately.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmPublish(false)}>Cancel</Button>
            <Button
              onClick={async () => {
                await onChangeStatus('PUBLISHED');
                setConfirmPublish(false);
              }}
              disabled={statusMutation.isPending}
            >
              {statusMutation.isPending ? 'Publishing…' : 'Publish'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function AutosaveIndicator({
  state,
  error,
  lastSavedAt,
  inline,
}: {
  state: 'idle' | 'pending' | 'saving' | 'saved' | 'error';
  error: string | null;
  lastSavedAt: Date | null;
  inline?: boolean;
}) {
  let icon: React.ReactNode = null;
  let text = '';
  let className = 'text-muted-foreground';

  switch (state) {
    case 'pending':
      icon = <Cloud className="h-3.5 w-3.5" />;
      text = 'Pending…';
      break;
    case 'saving':
      icon = <Loader2 className="h-3.5 w-3.5 animate-spin" />;
      text = 'Saving…';
      break;
    case 'saved':
      icon = <Check className="h-3.5 w-3.5 text-emerald-500" />;
      text = 'All changes saved';
      className = 'text-emerald-600 dark:text-emerald-400';
      break;
    case 'error':
      icon = <AlertCircle className="h-3.5 w-3.5 text-destructive" />;
      text = error || 'Save failed';
      className = 'text-destructive';
      break;
    default:
      if (lastSavedAt) {
        icon = <Check className="h-3.5 w-3.5" />;
        text = `Saved ${formatRelative(lastSavedAt)}`;
      } else {
        text = 'No unsaved changes';
      }
  }

  return (
    <div className={`inline-flex items-center gap-1.5 text-xs ${inline ? '' : 'px-2'} ${className}`}>
      {icon}
      <span>{text}</span>
    </div>
  );
}

function NotFound({ message }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center animate-fade-in">
      <h2 className="text-xl font-semibold">Article not found</h2>
      <p className="mt-2 text-sm text-muted-foreground">{message ?? "We couldn't find this article."}</p>
      <Button asChild className="mt-6">
        <Link to="/articles">Back to articles</Link>
      </Button>
    </div>
  );
}
