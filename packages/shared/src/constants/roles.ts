import type { Role } from '../types/user.types.js';

export const ROLES: Record<Role, { label: string; level: number }> = {
  SUPER_ADMIN: { label: 'Super Admin', level: 4 },
  ADMIN: { label: 'Admin', level: 3 },
  EDITOR: { label: 'Editor', level: 2 },
  USER: { label: 'User', level: 1 },
};

/** Check if roleA has equal or higher level than roleB */
export function hasRole(userRole: Role, requiredRole: Role): boolean {
  return ROLES[userRole].level >= ROLES[requiredRole].level;
}
