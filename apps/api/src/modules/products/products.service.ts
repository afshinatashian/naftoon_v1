import { prisma } from '../../config/database.js';
import { buildPaginationMeta, getPaginationParams } from '../../shared/pagination.js';
import { generateSlug } from '../../shared/slug.js';
import { sanitizeHtml } from '../../shared/sanitize.js';
import { AppError } from '../../middleware/error.middleware.js';
import type { CreateProductInput, UpdateProductInput, ListProductParams } from './products.schema.js';

export async function listProducts(query: ListProductParams, isAdmin: boolean = false) {
  const { category, grade, certification, region, search, sortBy = 'sortOrder', isActive = true } = query;
  const { skip, take } = getPaginationParams(query);

  const where: Record<string, any> = { deletedAt: null };
  if (!isAdmin) where.isActive = true;
  if (isActive !== undefined && isAdmin) where.isActive = isActive;
  if (category) where.category = category;
  if (grade) where.grade = grade;
  if (certification) where.certifications = { has: certification };
  if (region) where.regionalAvailability = { has: region };
  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { shortDescription: { contains: search, mode: 'insensitive' } },
    ];
  }

  const [items, total] = await Promise.all([
    prisma.product.findMany({
      where,
      select: {
        id: true,
        name: true,
        slug: true,
        shortDescription: true,
        category: true,
        grade: true,
        images: true,
        certifications: true,
        regionalAvailability: true,
        isActive: true,
        sortOrder: true,
        createdAt: true,
      },
      orderBy: sortBy === 'name' ? { name: 'asc' } : { [sortBy]: 'asc' },
      skip,
      take,
    }),
    prisma.product.count({ where }),
  ]);

  return {
    data: items,
    meta: buildPaginationMeta(total, query),
  };
}

export async function getProductBySlug(slug: string) {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const product = await prisma.product.findFirst({
    where: { slug, deletedAt: null, isActive: true },
    include: {
      priceData: {
        where: { timestamp: { gte: thirtyDaysAgo } },
        orderBy: { timestamp: 'desc' },
        take: 1,
      },
    },
  });
  if (!product) throw new AppError(404, 'NOT_FOUND', 'Product not found');
  return product;
}

export async function getProductById(id: number) {
  const product = await prisma.product.findFirst({
    where: { id, deletedAt: null },
    include: { priceData: true },
  });
  if (!product) throw new AppError(404, 'NOT_FOUND', 'Product not found');
  return product;
}

export async function compareProducts(ids: number[]) {
  if (ids.length < 2 || ids.length > 4) {
    throw new AppError(400, 'BAD_REQUEST', 'Provide 2 to 4 product IDs');
  }

  const products = await prisma.product.findMany({
    where: { id: { in: ids }, deletedAt: null, isActive: true },
  });

  if (products.length !== ids.length) {
    throw new AppError(400, 'BAD_REQUEST', 'One or more products not found');
  }

  return products;
}

export async function trackDatasheetDownload(id: number) {
  const product = await getProductById(id);

  if (product.datasheetUrl) {
    prisma.auditLog.create({
      data: {
        action: 'DATASHEET_DOWNLOAD',
        entity: 'Product',
        entityId: id,
      },
    }).catch(() => undefined);
  }

  return { datasheetUrl: product.datasheetUrl };
}

export async function createProduct(dto: CreateProductInput) {
  const description = sanitizeHtml(dto.description);
  let slug = dto.slug || generateSlug(dto.name);

  const existing = await prisma.product.findUnique({ where: { slug } });
  if (existing && existing.deletedAt === null) {
    slug = generateSlug(dto.name, Date.now());
  }

  const data: any = { ...dto, description, slug };
  if (data.specifications) data.specifications = JSON.parse(JSON.stringify(data.specifications));
  if (data.packaging) data.packaging = JSON.parse(JSON.stringify(data.packaging));

  return await prisma.product.create({
    data,
  });
}

export async function updateProduct(id: number, dto: UpdateProductInput) {
  const product = await getProductById(id);
  const data: any = { ...dto };

  if (dto.description) data.description = sanitizeHtml(dto.description);
  if (dto.name && dto.name !== product.name) {
    const newSlug = generateSlug(dto.name);
    const conflict = await prisma.product.findUnique({ where: { slug: newSlug } });
    if (conflict && conflict.id !== id && conflict.deletedAt === null) {
      data.slug = generateSlug(dto.name, Date.now());
    } else {
      data.slug = newSlug;
    }
  }
  if (data.specifications) data.specifications = JSON.parse(JSON.stringify(data.specifications));
  if (data.packaging) data.packaging = JSON.parse(JSON.stringify(data.packaging));

  return await prisma.product.update({
    where: { id },
    data,
  });
}

export async function softDeleteProduct(id: number) {
  await getProductById(id);
  return await prisma.product.update({
    where: { id },
    data: { deletedAt: new Date(), isActive: false },
  });
}
