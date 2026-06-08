import { prisma } from '../../config/database.js';
import { generateSlug } from '../../shared/slug.js';
import { sanitizeHtml } from '../../shared/sanitize.js';
import { getPaginationParams, buildPaginationMeta } from '../../shared/pagination.js';
import { AppError } from '../../middleware/error.middleware.js';
import { logger } from '../../shared/logger.js';
import type { z } from 'zod';
import type {
  createArticleSchema,
  updateArticleSchema,
  listArticlesSchema,
} from './articles.schema.js';

type CreateArticleDto = z.infer<typeof createArticleSchema>;
type UpdateArticleDto = z.infer<typeof updateArticleSchema>;
type ListArticlesQuery = z.infer<typeof listArticlesSchema>;

// ============================================================
// List Articles
// ============================================================

export async function listArticles(query: ListArticlesQuery, isAdmin = false) {
  const { page, limit, category, tag, search, status, authorId, sortBy, order } = query;
  const { skip, take } = getPaginationParams({ page, limit, sortBy, order });

  const where: Record<string, unknown> = {
    deletedAt: null,
  };

  // Public users only see published articles
  if (!isAdmin) {
    where['status'] = 'PUBLISHED';
    where['publishedAt'] = { lte: new Date() };
  } else if (status) {
    where['status'] = status;
  }

  if (category) where['category'] = category;
  if (authorId) where['authorId'] = authorId;
  if (tag) where['tags'] = { has: tag };
  if (search) {
    where['OR'] = [
      { title: { contains: search, mode: 'insensitive' } },
      { excerpt: { contains: search, mode: 'insensitive' } },
    ];
  }

  const orderBy: Record<string, string> = { [sortBy ?? 'publishedAt']: order ?? 'desc' };

  const [items, total] = await Promise.all([
    prisma.article.findMany({
      where,
      skip,
      take,
      orderBy,
      select: {
        id: true,
        title: true,
        slug: true,
        excerpt: true,
        category: true,
        tags: true,
        isExclusive: true,
        status: true,
        publishedAt: true,
        viewCount: true,
        createdAt: true,
        author: { select: { id: true, firstName: true, lastName: true, email: true } },
        coverImage: { select: { id: true, url: true, altText: true } },
      },
    }),
    prisma.article.count({ where }),
  ]);

  return { items, meta: buildPaginationMeta(total, { page, limit, sortBy: sortBy ?? 'publishedAt', order: order ?? 'desc' }) };
}

// ============================================================
// Get Article by Slug
// ============================================================

export async function getArticleBySlug(slug: string, userId?: number) {
  const article = await prisma.article.findFirst({
    where: { slug, deletedAt: null, status: 'PUBLISHED' },
    include: {
      author: { select: { id: true, firstName: true, lastName: true } },
      coverImage: { select: { id: true, url: true, altText: true } },
    },
  });

  if (!article) throw new AppError(404, 'NOT_FOUND', 'Article not found');

  // Exclusive content requires active subscription (simplified check)
  if (article.isExclusive && !userId) {
    throw new AppError(403, 'SUBSCRIPTION_REQUIRED', 'Subscription required');
  }

  // Increment view count (fire-and-forget, non-critical)
  prisma.article.update({ where: { id: article.id }, data: { viewCount: { increment: 1 } } })
    .catch((err) => logger.warn('Failed to increment article view count:', err));

  return article;
}

// ============================================================
// Get Article by ID (admin)
// ============================================================

export async function getArticleById(id: number) {
  const article = await prisma.article.findFirst({
    where: { id, deletedAt: null },
    include: {
      author: { select: { id: true, firstName: true, lastName: true, email: true } },
      coverImage: { select: { id: true, url: true, altText: true } },
    },
  });

  if (!article) throw new AppError(404, 'NOT_FOUND', 'Article not found');
  return article;
}

// ============================================================
// Create Article
// ============================================================

export async function createArticle(dto: CreateArticleDto, authorId: number) {
  const sanitizedContent = sanitizeHtml(dto.content);
  const baseSlug = generateSlug(dto.title);

  // Ensure slug uniqueness
  let slug = baseSlug;
  const existing = await prisma.article.findUnique({ where: { slug } });
  if (existing) slug = generateSlug(dto.title, Date.now());

  return prisma.article.create({
    data: {
      title: dto.title,
      slug,
      content: sanitizedContent,
      excerpt: dto.excerpt,
      category: dto.category,
      tags: dto.tags ?? [],
      coverImageId: dto.coverImageId,
      isExclusive: dto.isExclusive ?? false,
      status: 'DRAFT',
      scheduledAt: dto.scheduledAt,
      authorId,
    },
    include: {
      author: { select: { id: true, firstName: true, lastName: true } },
      coverImage: { select: { id: true, url: true, altText: true } },
    },
  });
}

// ============================================================
// Update Article
// ============================================================

export async function updateArticle(id: number, dto: UpdateArticleDto, userId: number, userRole: string) {
  const article = await getArticleById(id);

  // Editors can only edit their own articles
  if (userRole === 'EDITOR' && article.authorId !== userId) {
    throw new AppError(403, 'FORBIDDEN', 'You can only edit your own articles');
  }

  const updateData: Record<string, unknown> = {};

  if (dto.title !== undefined) {
    updateData['title'] = dto.title;
    const newSlug = generateSlug(dto.title);
    if (newSlug !== article.slug) {
      const existing = await prisma.article.findFirst({ where: { slug: newSlug, id: { not: id } } });
      updateData['slug'] = existing ? generateSlug(dto.title, Date.now()) : newSlug;
    }
  }
  if (dto.content !== undefined) updateData['content'] = sanitizeHtml(dto.content);
  if (dto.excerpt !== undefined) updateData['excerpt'] = dto.excerpt;
  if (dto.category !== undefined) updateData['category'] = dto.category;
  if (dto.tags !== undefined) updateData['tags'] = dto.tags;
  if (dto.coverImageId !== undefined) updateData['coverImageId'] = dto.coverImageId;
  if (dto.isExclusive !== undefined) updateData['isExclusive'] = dto.isExclusive;
  if (dto.scheduledAt !== undefined) updateData['scheduledAt'] = dto.scheduledAt;

  return prisma.article.update({
    where: { id },
    data: updateData,
    include: {
      author: { select: { id: true, firstName: true, lastName: true } },
      coverImage: { select: { id: true, url: true, altText: true } },
    },
  });
}

// ============================================================
// Change Status
// ============================================================

export async function changeArticleStatus(
  id: number,
  status: 'DRAFT' | 'REVIEW' | 'PUBLISHED' | 'ARCHIVED',
  userId: number,
  userRole: string,
) {
  const article = await getArticleById(id);

  if (userRole === 'EDITOR' && article.authorId !== userId) {
    throw new AppError(403, 'FORBIDDEN', 'You can only change status of your own articles');
  }

  const updateData: Record<string, unknown> = { status };
  if (status === 'PUBLISHED' && !article.publishedAt) {
    updateData['publishedAt'] = new Date();
  }

  return prisma.article.update({
    where: { id },
    data: updateData,
    select: { id: true, status: true, publishedAt: true },
  });
}

// ============================================================
// Soft Delete
// ============================================================

export async function softDeleteArticle(id: number) {
  await getArticleById(id);
  return prisma.article.update({
    where: { id },
    data: { deletedAt: new Date(), status: 'ARCHIVED' },
    select: { id: true, deletedAt: true },
  });
}

// ============================================================
// RSS Feed
// ============================================================

export async function generateRSS(baseUrl: string): Promise<string> {
  const articles = await prisma.article.findMany({
    where: { status: 'PUBLISHED', deletedAt: null, isExclusive: false },
    orderBy: { publishedAt: 'desc' },
    take: 20,
    select: {
      title: true,
      slug: true,
      excerpt: true,
      category: true,
      publishedAt: true,
      author: { select: { firstName: true, lastName: true } },
    },
  });

  const items = articles.map((a) => {
    const link = `${baseUrl}/news/${a.slug}`;
    const authorName = a.author
      ? `${a.author.firstName ?? ''} ${a.author.lastName ?? ''}`.trim()
      : 'Naftoon Editorial';
    const pubDate = a.publishedAt ? new Date(a.publishedAt).toUTCString() : '';
    const desc = a.excerpt ? `<![CDATA[${a.excerpt}]]>` : '';

    return `    <item>
      <title><![CDATA[${a.title}]]></title>
      <link>${link}</link>
      <guid isPermaLink="true">${link}</guid>
      <description>${desc}</description>
      <category>${a.category}</category>
      <author>${authorName}</author>
      <pubDate>${pubDate}</pubDate>
    </item>`;
  });

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Naftoon — News &amp; Media</title>
    <link>${baseUrl}</link>
    <description>Latest news and insights from the oil &amp; petrochemical industry</description>
    <language>en</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${baseUrl}/api/v1/articles/rss" rel="self" type="application/rss+xml"/>
${items.join('\n')}
  </channel>
</rss>`;
}
