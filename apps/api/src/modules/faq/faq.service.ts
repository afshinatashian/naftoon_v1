import { prisma } from '../../config/database.js';
import { buildPaginationMeta, getPaginationParams } from '../../shared/pagination.js';
import { AppError } from '../../middleware/error.middleware.js';
import type { CreateFaqInput, UpdateFaqInput, ListFaqParams } from './faq.schema.js';

export async function listFaq(query: ListFaqParams, isAdmin = false) {
  const { category, isActive } = query;
  const { skip, take } = getPaginationParams(query);

  const where: Record<string, any> = {};
  // Non-admin always sees only active FAQs; admin respects explicit isActive param or shows all
  if (!isAdmin) {
    where.isActive = true;
  } else if (isActive !== undefined) {
    where.isActive = isActive;
  }
  if (category) {
    where.category = category;
  }

  const [items, total] = await Promise.all([
    prisma.fAQ.findMany({
      where,
      orderBy: { sortOrder: 'asc' },
      skip,
      take,
    }),
    prisma.fAQ.count({ where }),
  ]);

  return {
    data: items,
    meta: buildPaginationMeta(total, query),
  };
}

export async function getFaqById(id: number) {
  const faq = await prisma.fAQ.findUnique({
    where: { id },
  });

  if (!faq) {
    throw new AppError(404, 'NOT_FOUND', 'FAQ item not found');
  }

  return faq;
}

export async function createFaq(dto: CreateFaqInput) {
  return await prisma.fAQ.create({
    data: dto,
  });
}

export async function updateFaq(id: number, dto: UpdateFaqInput) {
  const faq = await getFaqById(id);
  return await prisma.fAQ.update({
    where: { id },
    data: {
      ...dto,
    },
  });
}

export async function deleteFaq(id: number) {
  const faq = await getFaqById(id);
  return await prisma.fAQ.delete({
    where: { id },
  });
}
