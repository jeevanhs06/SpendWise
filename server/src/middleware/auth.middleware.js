import { prisma } from '../config/db.js';
import { AppError } from '../utils/errors.js';
import { verifyAccessToken } from '../utils/jwt.js';

export async function requireAuth(req, _res, next) {
  try {
    const bearer = req.headers.authorization;
    const token =
      req.cookies?.accessToken ||
      (bearer && bearer.startsWith('Bearer ') ? bearer.slice(7) : null);

    if (!token) {
      return next(new AppError('Authentication required', 401));
    }

    let decoded;
    try {
      decoded = verifyAccessToken(token);
    } catch {
      return next(new AppError('Invalid or expired access token', 401));
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, name: true, email: true, currency: true, createdAt: true },
    });

    if (!user) {
      return next(new AppError('User account no longer exists', 401));
    }

    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}
