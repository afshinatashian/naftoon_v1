import { Prisma } from '@prisma/client';
import { prisma } from '../../config/database.js';
import { Errors } from '../../middleware/error.middleware.js';
import { getPaginationParams, buildPaginationMeta } from '../../shared/pagination.js';
import type { ListUsersQuery, UpdateUserInput } from './users.schema.js';

const USER_SELECT = {
  id: true,
  email: true,
  role: true,
  firstName: true,
  lastName: true,
  phone: true,
  company: true,
  isActive: true,
  emailVerified: true,
  lastLoginAt: true,
  createdAt: true,
  updatedAt: true,
} as const;

export async function listUsers(query: ListUsersQuery) {
  const where: Prisma.UserWhereInput = {};

  if (query.role) where.role = query.role;
  if (query.isActive !== undefined) where.isActive = query.isActive;
  if (query.search) {
    where.OR = [
      { email: { contains: query.search, mode: 'insensitive' } },
      { firstName: { contains: query.search, mode: 'insensitive' } },
      { lastName: { contains: query.search, mode: 'insensitive' } },
      { company: { contains: query.search, mode: 'insensitive' } },
    ];
  }

  const { skip, take } = getPaginationParams(query);
  const ALLOWED_SORT: Set<string> = new Set(['id', 'email', 'firstName', 'lastName', 'company', 'createdAt', 'updatedAt', 'lastLoginAt']);
  const sortField = query.sortBy && ALLOWED_SORT.has(query.sortBy) ? query.sortBy : 'createdAt';
  const orderBy: Prisma.UserOrderByWithRelationInput = { [sortField]: query.order ?? 'desc' };

  const [users, total] = await Promise.all([
    prisma.user.findMany({ where, skip, take, orderBy, select: USER_SELECT }),
    prisma.user.count({ where }),
  ]);

  return { users, meta: buildPaginationMeta(total, query) };
}

export async function getUserById(id: number) {
  const user = await prisma.user.findUnique({ where: { id }, select: USER_SELECT });
  if (!user) throw Errors.notFound('User');
  return user;
}

export async function updateUser(id: number, data: UpdateUserInput) {
  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) throw Errors.notFound('User');

  return prisma.user.update({ where: { id }, data, select: USER_SELECT });
}

export async function deactivateUser(id: number, requesterId: number) {
  if (id === requesterId) {
    throw Errors.badRequest('You cannot deactivate your own account');
  }
  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) throw Errors.notFound('User');

  return prisma.user.update({
    where: { id },
    data: { isActive: false, refreshToken: null },
    select: USER_SELECT,
  });
}
