/**
 * Extend Express Request to include authenticated user data.
 * After JWT verification, req.user will contain the decoded token payload.
 */

export interface AuthUser {
  id: number;
  email: string;
  role: 'SUPER_ADMIN' | 'ADMIN' | 'EDITOR' | 'USER';
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}
