import path from 'path';
import fs from 'fs';
import { imageSize } from 'image-size';
import { prisma } from '../../config/database.js';
import { AppError } from '../../middleware/error.middleware.js';
import { getPaginationParams, buildPaginationMeta } from '../../shared/pagination.js';

const UPLOAD_DIR = process.env['UPLOAD_DIR'] ?? './uploads';

/**
 * Media URLs are stored RELATIVE (e.g. "/uploads/abc.png") rather than absolute.
 * Why:
 *   - They render correctly on any origin — naftoon.com, 212.113.116.144, staging,
 *     local dev — without re-migration.
 *   - They survive IP changes, SSL renewals, and domain swaps.
 *   - No mixed-content issues: the browser uses the same scheme as the page.
 * Where an absolute URL is actually needed (e.g. RSS, sitemap, OpenGraph), build
 * it at render time from request.protocol + request.host + the stored URL.
 */
function buildMediaUrl(filename: string): string {
  return `/uploads/${filename}`;
}

const IMAGE_EXT = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.bmp', '.avif']);
const MIME_BY_EXT: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.bmp': 'image/bmp',
  '.avif': 'image/avif',
};

function getDimensions(filePath: string): { width?: number; height?: number } {
  try {
    const buf = fs.readFileSync(filePath);
    const dims = imageSize(buf);
    return { width: dims.width, height: dims.height };
  } catch {
    return {};
  }
}

// ============================================================
// Upload single file
// ============================================================

export async function uploadFile(
  file: Express.Multer.File,
  uploadedBy?: number,
  altText?: string,
  folder?: string,
) {
  const filePath = path.join(UPLOAD_DIR, file.filename);
  const { width, height } = getDimensions(filePath);

  const url = buildMediaUrl(file.filename);

  const asset = await prisma.mediaAsset.create({
    data: {
      filename: file.filename,
      originalName: file.originalname,
      url,
      mimeType: file.mimetype,
      size: file.size,
      width,
      height,
      altText,
      folder,
      uploadedBy,
    },
  });

  return asset;
}

// ============================================================
// Bulk upload
// ============================================================

export async function uploadFiles(
  files: Express.Multer.File[],
  uploadedBy?: number,
  folder?: string,
) {
  return Promise.all(files.map((f) => uploadFile(f, uploadedBy, undefined, folder)));
}

// ============================================================
// List media
// ============================================================

export async function listMedia(query: {
  page: number;
  limit: number;
  folder?: string;
  mimeType?: string;
  search?: string;
  sortBy?: 'createdAt' | 'size' | 'originalName';
  order?: 'asc' | 'desc';
}) {
  const { page, limit, folder, mimeType, search, sortBy = 'createdAt', order = 'desc' } = query;
  const { skip, take } = getPaginationParams({ page, limit, sortBy, order });

  const where: Record<string, unknown> = {};
  if (folder) where['folder'] = folder;
  if (mimeType) where['mimeType'] = { startsWith: mimeType };
  if (search) {
    where['OR'] = [
      { originalName: { contains: search, mode: 'insensitive' } },
      { filename: { contains: search, mode: 'insensitive' } },
      { altText: { contains: search, mode: 'insensitive' } },
    ];
  }

  const [items, total] = await Promise.all([
    prisma.mediaAsset.findMany({
      where,
      skip,
      take,
      orderBy: { [sortBy]: order },
      include: { _count: { select: { articles: true } } },
    }),
    prisma.mediaAsset.count({ where }),
  ]);

  return { items, meta: buildPaginationMeta(total, { page, limit, sortBy, order }) };
}

// ============================================================
// Get one
// ============================================================

export async function getMediaById(id: number) {
  const asset = await prisma.mediaAsset.findUnique({
    where: { id },
    include: { _count: { select: { articles: true } } },
  });
  if (!asset) throw new AppError(404, 'NOT_FOUND', 'Media asset not found');
  return asset;
}

// ============================================================
// Update metadata
// ============================================================

export async function updateMedia(
  id: number,
  data: { altText?: string; folder?: string; originalName?: string },
) {
  await getMediaById(id);
  return prisma.mediaAsset.update({ where: { id }, data });
}

// ============================================================
// Find places where a media asset is referenced
// ============================================================

export async function findMediaUsage(id: number) {
  const asset = await getMediaById(id);

  // 1) Articles via FK
  const articles = await prisma.article.findMany({
    where: { coverImageId: id, deletedAt: null },
    select: { id: true, title: true, slug: true, status: true },
  });

  // 2) URL-based references in string fields and arrays
  const url = asset.url;
  const filenameSuffix = `/${asset.filename}`;

  const safe = async <T>(p: Promise<T>): Promise<T | []> => p.catch(() => [] as unknown as T);

  const [products, team, testimonials] = await Promise.all([
    safe(prisma.$queryRawUnsafe<{ id: number; name: string; slug: string }[]>(
      `SELECT id, name, slug FROM "Product"
       WHERE $1 = ANY(images)
          OR EXISTS (SELECT 1 FROM unnest(images) i WHERE i LIKE $2)
       LIMIT 100`,
      url,
      `%${filenameSuffix}`,
    )),
    safe(prisma.teamMember.findMany({
      where: { OR: [{ imageUrl: url }, { imageUrl: { endsWith: filenameSuffix } }] },
      select: { id: true, name: true, title: true },
    })),
    safe(prisma.testimonial.findMany({
      where: { OR: [{ imageUrl: url }, { imageUrl: { endsWith: filenameSuffix } }] },
      select: { id: true, clientName: true, company: true },
    })),
  ]);

  const totalReferences =
    articles.length +
    (Array.isArray(products) ? products.length : 0) +
    (Array.isArray(team) ? team.length : 0) +
    (Array.isArray(testimonials) ? testimonials.length : 0);

  return {
    asset,
    totalReferences,
    articles,
    products,
    team,
    testimonials,
  };
}

// ============================================================
// Delete (single)
// ============================================================

export async function deleteMedia(id: number, force = false) {
  const asset = await getMediaById(id);

  if (!force) {
    const usage = await findMediaUsage(id);
    if (usage.totalReferences > 0) {
      throw new AppError(
        409,
        'IN_USE',
        `This asset is referenced by ${usage.totalReferences} item(s). Pass force=true to delete anyway.`,
      );
    }
  }

  // Delete DB record first; if this fails nothing is lost
  await prisma.mediaAsset.delete({ where: { id } });

  // Then remove the file — failure here is non-fatal (orphaned file is recoverable)
  const filePath = path.join(UPLOAD_DIR, asset.filename);
  if (fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
    } catch (err) {
      console.warn(`Failed to delete file ${filePath}:`, err);
    }
  }

  return { id };
}

// ============================================================
// Bulk delete
// ============================================================

export async function deleteManyMedia(ids: number[], force = false) {
  const results: { id: number; deleted: boolean; reason?: string }[] = [];
  for (const id of ids) {
    try {
      await deleteMedia(id, force);
      results.push({ id, deleted: true });
    } catch (err) {
      results.push({
        id,
        deleted: false,
        reason: err instanceof Error ? err.message : 'failed',
      });
    }
  }
  return results;
}

// ============================================================
// Scan filesystem & import orphaned files into the DB
// ============================================================

export interface ScanResult {
  scanned: number;
  imported: number;
  skipped: number;
  details: { filename: string; status: 'imported' | 'skipped' | 'failed'; reason?: string; id?: number }[];
}

export async function scanAndImport(opts: { folder?: string } = {}): Promise<ScanResult> {
  const folder = opts.folder ?? 'imported';
  const out: ScanResult = { scanned: 0, imported: 0, skipped: 0, details: [] };

  if (!fs.existsSync(UPLOAD_DIR)) {
    return out;
  }

  const files = fs.readdirSync(UPLOAD_DIR);
  for (const filename of files) {
    if (filename.startsWith('.')) continue;
    const fullPath = path.join(UPLOAD_DIR, filename);
    const stat = fs.statSync(fullPath);
    if (!stat.isFile()) continue;
    out.scanned++;

    const ext = path.extname(filename).toLowerCase();
    if (!IMAGE_EXT.has(ext)) {
      out.skipped++;
      out.details.push({ filename, status: 'skipped', reason: 'not an image' });
      continue;
    }

    const existing = await prisma.mediaAsset.findFirst({ where: { filename } });
    if (existing) {
      out.skipped++;
      out.details.push({ filename, status: 'skipped', reason: 'already indexed', id: existing.id });
      continue;
    }

    try {
      const { width, height } = getDimensions(fullPath);
      const mime = MIME_BY_EXT[ext] ?? 'application/octet-stream';
      const asset = await prisma.mediaAsset.create({
        data: {
          filename,
          originalName: filename,
          url: buildMediaUrl(filename),
          mimeType: mime,
          size: stat.size,
          width,
          height,
          folder,
        },
      });
      out.imported++;
      out.details.push({ filename, status: 'imported', id: asset.id });
    } catch (err) {
      out.skipped++;
      out.details.push({
        filename,
        status: 'failed',
        reason: err instanceof Error ? err.message : 'unknown error',
      });
    }
  }

  return out;
}

// ============================================================
// Import a static asset shipped with the web app (apps/web/assets/*)
// Copies the file into the upload dir and indexes it.
// ============================================================

export async function importStaticAsset(
  srcAbsolutePath: string,
  opts: { folder?: string } = {},
): Promise<{ id: number; created: boolean }> {
  const folder = opts.folder ?? 'static';
  const base = path.basename(srcAbsolutePath);

  // De-duplicate by originalName + folder
  const existing = await prisma.mediaAsset.findFirst({
    where: { originalName: base, folder },
  });
  if (existing) return { id: existing.id, created: false };

  if (!fs.existsSync(srcAbsolutePath)) {
    throw new AppError(404, 'NOT_FOUND', `Source file not found: ${srcAbsolutePath}`);
  }

  if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

  const ext = path.extname(base).toLowerCase();
  const safeBase = base.replace(/[^a-zA-Z0-9._-]/g, '_');
  const destName = `${Date.now()}-static-${safeBase}`;
  const destPath = path.join(UPLOAD_DIR, destName);
  fs.copyFileSync(srcAbsolutePath, destPath);

  const stat = fs.statSync(destPath);
  const { width, height } = getDimensions(destPath);
  const mime = MIME_BY_EXT[ext] ?? 'application/octet-stream';

  const asset = await prisma.mediaAsset.create({
    data: {
      filename: destName,
      originalName: base,
      url: buildMediaUrl(destName),
      mimeType: mime,
      size: stat.size,
      width,
      height,
      folder,
    },
  });

  return { id: asset.id, created: true };
}

export async function importStaticDirectory(srcDir: string, folder = 'static'): Promise<ScanResult> {
  const out: ScanResult = { scanned: 0, imported: 0, skipped: 0, details: [] };
  if (!fs.existsSync(srcDir)) return out;
  const files = fs.readdirSync(srcDir);
  for (const filename of files) {
    if (filename.startsWith('.')) continue;
    const full = path.join(srcDir, filename);
    const stat = fs.statSync(full);
    if (!stat.isFile()) continue;
    out.scanned++;
    const ext = path.extname(filename).toLowerCase();
    if (!IMAGE_EXT.has(ext)) {
      out.skipped++;
      out.details.push({ filename, status: 'skipped', reason: 'not an image' });
      continue;
    }
    try {
      const res = await importStaticAsset(full, { folder });
      if (res.created) {
        out.imported++;
        out.details.push({ filename, status: 'imported', id: res.id });
      } else {
        out.skipped++;
        out.details.push({ filename, status: 'skipped', reason: 'already imported', id: res.id });
      }
    } catch (err) {
      out.skipped++;
      out.details.push({
        filename,
        status: 'failed',
        reason: err instanceof Error ? err.message : 'unknown error',
      });
    }
  }
  return out;
}
