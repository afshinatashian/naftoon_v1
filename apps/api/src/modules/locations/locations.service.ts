import { prisma } from '../../config/database.js';
import { buildPaginationMeta, getPaginationParams } from '../../shared/pagination.js';
import { AppError } from '../../middleware/error.middleware.js';
import type { CreateLocationInput, UpdateLocationInput, ListLocationParams } from './locations.schema.js';

// Serialize Decimal fields to plain numbers (Prisma Decimal doesn't auto-serialize to JSON)
function serializeLocation(loc: any) {
  return {
    ...loc,
    latitude: loc.latitude ? parseFloat(loc.latitude.toString()) : null,
    longitude: loc.longitude ? parseFloat(loc.longitude.toString()) : null,
  };
}

export async function listLocations(query: ListLocationParams) {
  const { isActive = true } = query;
  const { skip, take } = getPaginationParams(query);

  const where: Record<string, any> = {};
  if (isActive !== undefined) {
    where.isActive = isActive;
  }

  const [items, total] = await Promise.all([
    prisma.officeLocation.findMany({
      where,
      orderBy: [{ isHQ: 'desc' }, { sortOrder: 'asc' }],
      skip,
      take,
    }),
    prisma.officeLocation.count({ where }),
  ]);

  return {
    data: items.map(serializeLocation),
    meta: buildPaginationMeta(total, query),
  };
}

export async function getLocationById(id: number) {
  const location = await prisma.officeLocation.findUnique({ where: { id } });
  if (!location) throw new AppError(404, 'NOT_FOUND', 'Location not found');
  return serializeLocation(location);
}

export async function createLocation(dto: CreateLocationInput) {
  const location = await prisma.officeLocation.create({ data: dto });
  return serializeLocation(location);
}

export async function updateLocation(id: number, dto: UpdateLocationInput) {
  await getLocationById(id);
  const location = await prisma.officeLocation.update({ where: { id }, data: dto });
  return serializeLocation(location);
}

export async function deleteLocation(id: number) {
  await getLocationById(id);
  const location = await prisma.officeLocation.delete({ where: { id } });
  return serializeLocation(location);
}
