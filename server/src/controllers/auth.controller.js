import * as authService from '../services/auth.service.js';
import {
  ACCESS_COOKIE_MAX_AGE,
  REFRESH_COOKIE_MAX_AGE,
  REMEMBER_COOKIE_MAX_AGE,
  getCookieOptions,
} from '../utils/jwt.js';

function setAuthCookies(res, accessToken, refreshToken, rememberMe = false) {
  res.cookie('accessToken', accessToken, getCookieOptions(ACCESS_COOKIE_MAX_AGE));
  res.cookie(
    'refreshToken',
    refreshToken,
    getCookieOptions(rememberMe ? REMEMBER_COOKIE_MAX_AGE : REFRESH_COOKIE_MAX_AGE)
  );
}

export async function register(req, res, next) {
  try {
    const result = await authService.registerUser(req.body);
    setAuthCookies(res, result.accessToken, result.refreshToken, false);
    res.status(201).json({
      success: true,
      data: { user: result.user, accessToken: result.accessToken },
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const result = await authService.loginUser(req.body);
    setAuthCookies(res, result.accessToken, result.refreshToken, result.rememberMe);
    res.json({
      success: true,
      data: { user: result.user, accessToken: result.accessToken },
    });
  } catch (err) {
    next(err);
  }
}

export async function refresh(req, res, next) {
  try {
    const token = req.cookies?.refreshToken;
    const result = await authService.refreshUserTokens(token);
    setAuthCookies(res, result.accessToken, result.refreshToken, result.rememberMe);
    res.json({
      success: true,
      data: { user: result.user, accessToken: result.accessToken },
    });
  } catch (err) {
    next(err);
  }
}

export function logout(_req, res) {
  res.clearCookie('accessToken', getCookieOptions());
  res.clearCookie('refreshToken', getCookieOptions());
  res.json({
    success: true,
    message: 'Logged out successfully',
  });
}

export function me(req, res) {
  res.json({
    success: true,
    data: { user: req.user },
  });
}

export async function forgotPassword(req, res, next) {
  try {
    const result = await authService.requestPasswordReset(req.body.email);
    res.json({
      success: true,
      ...result,
    });
  } catch (err) {
    next(err);
  }
}

export async function resetPassword(req, res, next) {
  try {
    const result = await authService.resetPassword(req.body);
    res.json({
      success: true,
      ...result,
    });
  } catch (err) {
    next(err);
  }
}
