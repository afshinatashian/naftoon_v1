import { prisma } from '../../config/database.js';
import { buildPaginationMeta, getPaginationParams } from '../../shared/pagination.js';
import { generateSlug } from '../../shared/slug.js';
import { sanitizeHtml } from '../../shared/sanitize.js';
import { AppError } from '../../middleware/error.middleware.js';
import type { CreateServiceInput, UpdateServiceInput, CreateCaseStudyInput, UpdateCaseStudyInput, ListServiceParams } from './services.schema.js';

export async function listServices(query: ListServiceParams, isAdmin: boolean = false) {
  const { category, isActive = true } = query;
  const { skip, take } = getPaginationParams(query);

  const where: Record<string, any> = { deletedAt: null };
  if (!isAdmin) where.isActive = true;
  if (isActive !== undefined && isAdmin) where.isActive = isActive;
  if (category) where.category = category;

  const [items, total] = await Promise.all([
    prisma.service.findMany({
      where,
      select: {
        id: true,
        name: true,
        slug: true,
        shortDescription: true,
        category: true,
        isActive: true,
        sortOrder: true,
        createdAt: true,
        _count: { select: { caseStudies: true, testimonials: true } },
      },
      orderBy: { sortOrder: 'asc' },
      skip,
      take,
    }),
    prisma.service.count({ where }),
  ]);

  return {
    data: items,
    meta: buildPaginationMeta(total, query),
  };
}

export async function getServiceBySlug(slug: string) {
  const service = await prisma.service.findFirst({
    where: { slug, deletedAt: null, isActive: true },
    include: {
      caseStudies: { orderBy: { sortOrder: 'asc' } },
      testimonials: { where: { isActive: true }, orderBy: { sortOrder: 'asc' } },
    },
  });
  if (!service) throw new AppError(404, 'NOT_FOUND', 'Service not found');
  return service;
}

export async function getServiceById(id: number) {
  const service = await prisma.service.findFirst({
    where: { id, deletedAt: null },
    include: { caseStudies: true, testimonials: true },
  });
  if (!service) throw new AppError(404, 'NOT_FOUND', 'Service not found');
  return service;
}

export async function createService(dto: CreateServiceInput) {
  const description = sanitizeHtml(dto.description);
  let slug = dto.slug || generateSlug(dto.name);

  const existing = await prisma.service.findUnique({ where: { slug } });
  if (existing && existing.deletedAt === null) {
    slug = generateSlug(dto.name, Date.now());
  }

  const data: any = { ...dto, description, slug };
  if (data.serviceAreas) data.serviceAreas = JSON.parse(JSON.stringify(data.serviceAreas));
  if (data.processFlow) data.processFlow = JSON.parse(JSON.stringify(data.processFlow));

  return await prisma.service.create({
    data,
    include: { caseStudies: true, testimonials: true },
  });
}

export async function updateService(id: number, dto: UpdateServiceInput) {
  const service = await getServiceById(id);
  const data: any = { ...dto };

  if (dto.description) data.description = sanitizeHtml(dto.description);
  if (dto.name && dto.name !== service.name) {
    const newSlug = generateSlug(dto.name);
    const conflict = await prisma.service.findUnique({ where: { slug: newSlug } });
    if (conflict && conflict.id !== id && conflict.deletedAt === null) {
      data.slug = generateSlug(dto.name, Date.now());
    } else {
      data.slug = newSlug;
    }
  }
  if (data.serviceAreas) data.serviceAreas = JSON.parse(JSON.stringify(data.serviceAreas));
  if (data.processFlow) data.processFlow = JSON.parse(JSON.stringify(data.processFlow));

  return await prisma.service.update({
    where: { id },
    data,
    include: { caseStudies: true, testimonials: true },
  });
}

export async function softDeleteService(id: number) {
  await getServiceById(id);
  return await prisma.service.update({
    where: { id },
    data: { deletedAt: new Date(), isActive: false },
  });
}

export async function createCaseStudy(serviceId: number, dto: CreateCaseStudyInput) {
  await getServiceById(serviceId);
  return await prisma.caseStudy.create({
    data: { ...dto, serviceId },
  });
}

export async function updateCaseStudy(serviceId: number, csId: number, dto: UpdateCaseStudyInput) {
  const cs = await prisma.caseStudy.findUnique({ where: { id: csId } });
  if (!cs || cs.serviceId !== serviceId) {
    throw new AppError(404, 'NOT_FOUND', 'Case study not found');
  }
  return await prisma.caseStudy.update({ where: { id: csId }, data: dto });
}

export async function deleteCaseStudy(serviceId: number, csId: number) {
  const cs = await prisma.caseStudy.findUnique({ where: { id: csId } });
  if (!cs || cs.serviceId !== serviceId) {
    throw new AppError(404, 'NOT_FOUND', 'Case study not found');
  }
  return await prisma.caseStudy.delete({ where: { id: csId } });
}
