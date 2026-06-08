import { prisma } from '../../config/database.js';
import { buildPaginationMeta, getPaginationParams } from '../../shared/pagination.js';
import { AppError } from '../../middleware/error.middleware.js';
import type { CreateTestimonialInput, UpdateTestimonialInput, ListTestimonialParams } from './testimonials.schema.js';

export async function listTestimonials(query: ListTestimonialParams) {
  const { serviceId, isActive = true } = query;
  const { skip, take } = getPaginationParams(query);

  const where: Record<string, any> = {};
  if (isActive !== undefined) where.isActive = isActive;
  if (serviceId) where.serviceId = serviceId;

  const [items, total] = await Promise.all([
    prisma.testimonial.findMany({
      where,
      include: { service: { select: { id: true, name: true, slug: true } } },
      orderBy: { sortOrder: 'asc' },
      skip,
      take,
    }),
    prisma.testimonial.count({ where }),
  ]);

  return {
    data: items,
    meta: buildPaginationMeta(total, query),
  };
}

export async function getTestimonialById(id: number) {
  const testimonial = await prisma.testimonial.findUnique({
    where: { id },
    include: { service: { select: { id: true, name: true, slug: true } } },
  });
  if (!testimonial) throw new AppError(404, 'NOT_FOUND', 'Testimonial not found');
  return testimonial;
}

export async function createTestimonial(dto: CreateTestimonialInput) {
  if (dto.serviceId) {
    const service = await prisma.service.findUnique({ where: { id: dto.serviceId } });
    if (!service) throw new AppError(400, 'BAD_REQUEST', 'Service not found');
  }
  return await prisma.testimonial.create({
    data: dto,
    include: { service: { select: { id: true, name: true, slug: true } } },
  });
}

export async function updateTestimonial(id: number, dto: UpdateTestimonialInput) {
  await getTestimonialById(id);
  if (dto.serviceId) {
    const service = await prisma.service.findUnique({ where: { id: dto.serviceId } });
    if (!service) throw new AppError(400, 'BAD_REQUEST', 'Service not found');
  }
  return await prisma.testimonial.update({
    where: { id },
    data: dto,
    include: { service: { select: { id: true, name: true, slug: true } } },
  });
}

export async function deleteTestimonial(id: number) {
  await getTestimonialById(id);
  return await prisma.testimonial.delete({ where: { id } });
}
