import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { ApiResponse } from '../utils/apiResponse';
import prisma from '../config/prisma';

// Import the extended Request type
import '../types/express';

export const getUserProfile = asyncHandler(async (req: Request, res: Response) => {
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
      createdAt: true,
      updatedAt: true,
      instructorProfile: true,
    },
  });

  if (!user) {
    return ApiResponse.error(res, 'User not found', 404);
  }

  ApiResponse.success(res, 'User profile fetched successfully', { user });
});

export const updateUserProfile = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    return ApiResponse.error(res, 'User not authenticated', 401);
  }

  const { name, avatar } = req.body;

  const user = await prisma.user.update({
    where: { id: req.user.userId },
    data: {
      name,
      avatar,
    },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      avatar: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  ApiResponse.success(res, 'Profile updated successfully', { user });
});

export const becomeInstructor = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    return ApiResponse.error(res, 'User not authenticated', 401);
  }

  const { bio, expertise, website, socialLinks } = req.body;

  // Update user role
  const user = await prisma.user.update({
    where: { id: req.user.userId },
    data: {
      role: 'INSTRUCTOR',
      instructorProfile: {
        create: {
          bio,
          expertise: expertise || [],
          website,
          socialLinks,
        },
      },
    },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      instructorProfile: true,
    },
  });

  ApiResponse.success(res, 'Congratulations! You are now an instructor', { user });
});