import { z } from 'zod';
import * as profileService from '../services/profile.service.js';
import { SUPPORTED_CURRENCIES } from '../utils/defaults.js';
import { AppError } from '../utils/errors.js';
import { getCookieOptions } from '../utils/jwt.js';

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().toLowerCase(),
  currency: z.enum(SUPPORTED_CURRENCIES),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z
    .string()
    .min(8, 'New password must be at least 8 characters')
    .regex(/[A-Za-z]/, 'Password must contain at least one letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
});

export async function updateProfile(req, res, next) {
  try {
    const parsed = updateProfileSchema.safeParse(req.body);
    if (!parsed.success) return next(new AppError(parsed.error.issues[0].message, 400));
    const user = await profileService.updateProfile(req.user.id, parsed.data);
    res.json({ success: true, data: { user } });
  } catch (err) {
    next(err);
  }
}

export async function changePassword(req, res, next) {
  try {
    const parsed = changePasswordSchema.safeParse(req.body);
    if (!parsed.success) return next(new AppError(parsed.error.issues[0].message, 400));
    await profileService.changePassword(req.user.id, parsed.data);
    res.json({ success: true, message: 'Password updated successfully' });
  } catch (err) {
    next(err);
  }
}

export async function deleteAccount(req, res, next) {
  try {
    const password = req.body?.password;
    if (!password) return next(new AppError('Password is required to delete account', 400));
    await profileService.deleteAccount(req.user.id, password);
    res.clearCookie('accessToken', getCookieOptions());
    res.clearCookie('refreshToken', getCookieOptions());
    res.json({ success: true, message: 'Account deleted' });
  } catch (err) {
    next(err);
  }
}
