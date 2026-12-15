import assert from 'node:assert/strict';
import test from 'node:test';
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from '../src/validators/auth.validator.js';
import {
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
} from '../src/utils/jwt.js';

test('registerSchema validates matching passwords and defaults currency to INR', () => {
  const parsed = registerSchema.parse({
    name: 'Aarav Sharma',
    email: 'AARAV@Example.com',
    password: 'Password123',
    confirmPassword: 'Password123',
  });

  assert.equal(parsed.email, 'aarav@example.com');
  assert.equal(parsed.currency, 'INR');
});

test('registerSchema rejects mismatched passwords', () => {
  const res = registerSchema.safeParse({
    name: 'Aarav Sharma',
    email: 'aarav@example.com',
    password: 'Password123',
    confirmPassword: 'Password999',
  });

  assert.equal(res.success, false);
  assert.equal(res.error.issues[0].path[0], 'confirmPassword');
});

test('loginSchema defaults rememberMe to false', () => {
  const parsed = loginSchema.parse({
    email: 'user@example.com',
    password: 'secret',
  });
  assert.equal(parsed.rememberMe, false);
});

test('forgotPasswordSchema and resetPasswordSchema validate inputs', () => {
  assert.equal(
    forgotPasswordSchema.safeParse({ email: 'not-an-email' }).success,
    false
  );
  assert.equal(
    resetPasswordSchema.safeParse({
      token: 'short',
      password: 'Password123',
      confirmPassword: 'Password123',
    }).success,
    false
  );
});

test('JWT access and refresh tokens round-trip userId', () => {
  const access = signAccessToken({ userId: 'user_123' });
  const decodedAccess = verifyAccessToken(access);
  assert.equal(decodedAccess.userId, 'user_123');

  const refresh = signRefreshToken({ userId: 'user_123', rememberMe: true }, true);
  const decodedRefresh = verifyRefreshToken(refresh);
  assert.equal(decodedRefresh.userId, 'user_123');
  assert.equal(decodedRefresh.rememberMe, true);
});
