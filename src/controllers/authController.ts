import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { ApiResponse } from '../utils/apiResponse';
import { hashPassword, comparePassword } from '../utils/hash';
import { generateTokens, verifyRefreshToken } from '../utils/jwt';
import prisma from '../config/prisma';

// Import the extended Request type
import '../types/express';

export const register = asyncHandler(async (req: Request, res: Response) => {
  const { email, password, name, role = 'STUDENT' } = req.body;
  console.log("check body", req.body);
  

  // Check if user exists
  const existingUser = await prisma.user.findUnique({
    where: { email }
  });

  if (existingUser) {
    return ApiResponse.error(res, 'User already exists with this email', 400);
  }

  // Hash password
  const hashedPassword = await hashPassword(password);

  // Create user
  const user = await prisma.user.create({
    data: {
      email,
      password: hashedPassword,
      name,
      role
    },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      createdAt: true
    }
  });

  // Generate tokens
  const tokens = generateTokens({
    userId: user.id,
    email: user.email,
    role: user.role
  });

  ApiResponse.success(res, 'User registered successfully', {
    user,
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken
  }, 201);
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body;

  // Find user
  const user = await prisma.user.findUnique({
    where: { email }
  });

  if (!user) {
    return ApiResponse.error(res, 'Invalid credentials', 401);
  }

  // Check password
  const isPasswordValid = await comparePassword(password, user.password);
  if (!isPasswordValid) {
    return ApiResponse.error(res, 'Invalid credentials', 401);
  }

  // Generate tokens
  const tokens = generateTokens({
    userId: user.id,
    email: user.email,
    role: user.role
  });

  ApiResponse.success(res, 'Login successful', {
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      avatar: user.avatar
    },
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken
  });
});

export const refreshToken = asyncHandler(async (req: Request, res: Response) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    return ApiResponse.error(res, 'Refresh token required', 401);
  }

  const decoded = verifyRefreshToken(refreshToken) as any;

  // Generate new tokens
  const tokens = generateTokens({
    userId: decoded.userId,
    email: decoded.email,
    role: decoded.role
  });

  ApiResponse.success(res, 'Token refreshed successfully', {
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken
  });
});

export const getMe = asyncHandler(async (req: Request, res: Response) => {
  // Now TypeScript knows about req.user
  if (!req.user) {
    return ApiResponse.error(res, 'User not authenticated', 401);
  }

  const user = await prisma.user.findUnique({
    where: { id: req.user.userId },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      avatar: true,
      createdAt: true
    }
  });

  ApiResponse.success(res, 'User profile fetched successfully', { user });
});