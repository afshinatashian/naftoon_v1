import bcrypt from 'bcrypt';
import jwt, { type SignOptions } from 'jsonwebtoken';
import crypto from 'crypto';
import { prisma } from '../../config/database.js';
import { env } from '../../config/env.js';
import { Errors } from '../../middleware/error.middleware.js';
import { sendEmail } from '../../shared/email.js';
import type { RegisterInput, LoginInput, UpdateProfileInput } from './auth.schema.js';
import type { AuthUser } from '../../types/express.js';

const BCRYPT_ROUNDS = 12;

function generateAccessToken(user: AuthUser): string {
  const options: SignOptions = { expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'] };
  const payload = { id: user.id, email: user.email, role: user.role };
  return jwt.sign(payload, env.JWT_SECRET, options);
}

function generateRefreshToken(userId: number): string {
  const options: SignOptions = { expiresIn: env.REFRESH_TOKEN_EXPIRES_IN as SignOptions['expiresIn'] };
  return jwt.sign({ sub: userId }, env.REFRESH_TOKEN_SECRET, options);
}

function toAuthUser(user: { id: number; email: string; role: string }): AuthUser {
  return { id: user.id, email: user.email, role: user.role as AuthUser['role'] };
}

const USER_PUBLIC_SELECT = {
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
} as const;

export async function register(input: RegisterInput) {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) {
    throw Errors.conflict('An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
  const emailVerifyToken = crypto.randomBytes(32).toString('hex');

  const user = await prisma.user.create({
    data: {
      email: input.email,
      passwordHash,
      firstName: input.firstName,
      lastName: input.lastName,
      emailVerifyToken,
    },
  });

  const accessToken = generateAccessToken(toAuthUser(user));
  const refreshToken = generateRefreshToken(user.id);

  await prisma.user.update({
    where: { id: user.id },
    data: { refreshToken: await bcrypt.hash(refreshToken, 8) },
  });

  // Fire and forget — don't block registration on email failure
  sendEmail({
    to: user.email,
    subject: 'Verify your Naftoon account',
    html: `
      <h2>Welcome to Naftoon</h2>
      <p>Please verify your email by clicking the link below:</p>
      <a href="${env.FRONTEND_URL}/verify-email?token=${emailVerifyToken}">Verify Email</a>
      <p>This link expires in 24 hours.</p>
    `,
  });

  return { user: toAuthUser(user), accessToken, refreshToken };
}

export async function login(input: LoginInput) {
  const user = await prisma.user.findUnique({ where: { email: input.email } });

  // Same error message for "not found" and "wrong password" to prevent enumeration
  if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
    throw Errors.unauthorized('Invalid email or password');
  }

  if (!user.isActive) {
    throw Errors.forbidden('Your account has been deactivated. Please contact support.');
  }

  const accessToken = generateAccessToken(toAuthUser(user));
  const refreshToken = generateRefreshToken(user.id);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      refreshToken: await bcrypt.hash(refreshToken, 8),
      lastLoginAt: new Date(),
    },
  });

  return { user: toAuthUser(user), accessToken, refreshToken };
}

export async function refreshToken(token: string) {
  let payload: { sub: number };
  try {
    payload = jwt.verify(token, env.REFRESH_TOKEN_SECRET) as unknown as { sub: number };
  } catch {
    throw Errors.unauthorized('Invalid or expired refresh token');
  }

  const user = await prisma.user.findUnique({ where: { id: payload.sub } });
  if (!user?.refreshToken) {
    throw Errors.unauthorized('Invalid refresh token');
  }

  const isValid = await bcrypt.compare(token, user.refreshToken);
  if (!isValid) {
    throw Errors.unauthorized('Invalid refresh token');
  }

  if (!user.isActive) {
    throw Errors.forbidden('Account is deactivated');
  }

  const newAccessToken = generateAccessToken(toAuthUser(user));
  const newRefreshToken = generateRefreshToken(user.id);

  await prisma.user.update({
    where: { id: user.id },
    data: { refreshToken: await bcrypt.hash(newRefreshToken, 8) },
  });

  return { user: toAuthUser(user), accessToken: newAccessToken, refreshToken: newRefreshToken };
}

export async function logout(userId: number) {
  await prisma.user.update({
    where: { id: userId },
    data: { refreshToken: null },
  });
}

export async function forgotPassword(email: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return; // Don't reveal whether the email exists

  const resetToken = crypto.randomBytes(32).toString('hex');
  const resetExpiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

  await prisma.user.update({
    where: { id: user.id },
    data: { passwordResetToken: resetToken, passwordResetExpiry: resetExpiry },
  });

  sendEmail({
    to: user.email,
    subject: 'Reset your Naftoon password',
    html: `
      <h2>Password Reset Request</h2>
      <p>Click the link below to reset your password. This link expires in 1 hour.</p>
      <a href="${env.FRONTEND_URL}/reset-password?token=${resetToken}">Reset Password</a>
      <p>If you didn't request this, you can safely ignore this email.</p>
    `,
  });
}

export async function resetPassword(token: string, newPassword: string) {
  const user = await prisma.user.findFirst({
    where: {
      passwordResetToken: token,
      passwordResetExpiry: { gt: new Date() },
    },
  });

  if (!user) {
    throw Errors.badRequest('Invalid or expired reset token');
  }

  const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash,
      passwordResetToken: null,
      passwordResetExpiry: null,
      refreshToken: null, // Invalidate all active sessions
    },
  });
}

export async function verifyEmail(token: string) {
  const user = await prisma.user.findFirst({
    where: { emailVerifyToken: token },
  });

  if (!user) {
    throw Errors.badRequest('Invalid verification token');
  }

  if (!user.emailVerified) {
    await prisma.user.update({
      where: { id: user.id },
      data: { emailVerified: true, emailVerifyToken: null },
    });
  }
}

export async function changePassword(userId: number, currentPassword: string, newPassword: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw Errors.notFound('User');

  const isValid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!isValid) {
    throw Errors.badRequest('Current password is incorrect');
  }

  const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);

  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash, refreshToken: null },
  });
}

export async function getMe(userId: number) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: USER_PUBLIC_SELECT,
  });
  if (!user) throw Errors.notFound('User');
  return user;
}

export async function updateMe(userId: number, data: UpdateProfileInput) {
  return prisma.user.update({
    where: { id: userId },
    data,
    select: USER_PUBLIC_SELECT,
  });
}
