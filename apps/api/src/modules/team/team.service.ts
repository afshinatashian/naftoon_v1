import { prisma } from '../../config/database.js';
import { buildPaginationMeta, getPaginationParams } from '../../shared/pagination.js';
import { AppError } from '../../middleware/error.middleware.js';
import type { CreateTeamMemberInput, UpdateTeamMemberInput, ListTeamParams } from './team.schema.js';

export async function listTeamMembers(query: ListTeamParams) {
  const { isActive = true } = query;
  const { skip, take } = getPaginationParams(query);

  const where: Record<string, any> = {};
  if (isActive !== undefined) {
    where.isActive = isActive;
  }

  const [items, total] = await Promise.all([
    prisma.teamMember.findMany({
      where,
      orderBy: { sortOrder: 'asc' },
      skip,
      take,
    }),
    prisma.teamMember.count({ where }),
  ]);

  return {
    data: items,
    meta: buildPaginationMeta(total, query),
  };
}

export async function getTeamMemberById(id: number) {
  const member = await prisma.teamMember.findUnique({ where: { id } });
  if (!member) throw new AppError(404, 'NOT_FOUND', 'Team member not found');
  return member;
}

export async function createTeamMember(dto: CreateTeamMemberInput) {
  return await prisma.teamMember.create({ data: dto });
}

export async function updateTeamMember(id: number, dto: UpdateTeamMemberInput) {
  await getTeamMemberById(id);
  return await prisma.teamMember.update({ where: { id }, data: dto });
}

export async function deleteTeamMember(id: number) {
  await getTeamMemberById(id);
  return await prisma.teamMember.delete({ where: { id } });
}
