import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { ApiResponse } from '../utils/apiResponse';
import { LiveSessionService } from '../services/liveSessionService';
import prisma from '../config/prisma';

export const createLiveSession = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    return ApiResponse.error(res, 'User not authenticated', 401);
  }

  const { title, description, scheduledAt, duration, courseId } = req.body;

  if (!title || !scheduledAt || !duration) {
    return ApiResponse.error(res, 'Title, scheduled date, and duration are required', 400);
  }

  // Validate scheduled date is in the future
  const scheduledDate = new Date(scheduledAt);
  if (scheduledDate <= new Date()) {
    return ApiResponse.error(res, 'Scheduled date must be in the future', 400);
  }

  // If courseId is provided, verify the instructor owns the course
  if (courseId) {
    const course = await prisma.course.findFirst({
      where: {
        id: courseId,
        instructorId: req.user.userId,
      },
    });

    if (!course) {
      return ApiResponse.error(res, 'Course not found or access denied', 403);
    }
  }

  const session = await LiveSessionService.createLiveSession(req.user.userId, {
    title,
    description,
    scheduledAt: scheduledDate,
    duration: parseInt(duration),
    courseId: courseId || null,
  });

  ApiResponse.success(res, 'Live session created successfully', { session }, 201);
});

export const getInstructorSessions = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    return ApiResponse.error(res, 'User not authenticated', 401);
  }

  const sessions = await LiveSessionService.getInstructorSessions(req.user.userId);

  ApiResponse.success(res, 'Sessions fetched successfully', { sessions });
});

export const getUpcomingSessions = asyncHandler(async (req: Request, res: Response) => {
  const sessions = await LiveSessionService.getUpcomingSessions(req.user?.userId);

  ApiResponse.success(res, 'Upcoming sessions fetched successfully', { sessions });
});

export const getSessionDetails = asyncHandler(async (req: Request, res: Response) => {
  const { sessionId } = req.params;

  const session = await LiveSessionService.getSessionDetails(sessionId, req.user?.userId);

  ApiResponse.success(res, 'Session details fetched successfully', { session });
});

export const joinSession = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    return ApiResponse.error(res, 'User not authenticated', 401);
  }

  const { sessionId } = req.params;
  const { role = 'LISTENER' } = req.body;

  // Get user details from database to ensure we have the name
  const user = await prisma.user.findUnique({
    where: { id: req.user.userId },
    select: { name: true, email: true }
  });

  if (!user) {
    return ApiResponse.error(res, 'User not found', 404);
  }

  const userName = user.name || user.email;

  const joinData = await LiveSessionService.joinSession(
    sessionId,
    req.user.userId,
    userName,
    role as 'HOST' | 'SPEAKER' | 'LISTENER'
  );

  ApiResponse.success(res, 'Joined session successfully', joinData);
});

export const leaveSession = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    return ApiResponse.error(res, 'User not authenticated', 401);
  }

  const { sessionId } = req.params;

  const participant = await LiveSessionService.leaveSession(sessionId, req.user.userId);

  ApiResponse.success(res, 'Left session successfully', { participant });
});

export const endSession = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    return ApiResponse.error(res, 'User not authenticated', 401);
  }

  const { sessionId } = req.params;
  const { recordingUrl } = req.body;

  const session = await LiveSessionService.endSession(sessionId, req.user.userId, recordingUrl);

  ApiResponse.success(res, 'Session ended successfully', { session });
});

export const getSessionAnalytics = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    return ApiResponse.error(res, 'User not authenticated', 401);
  }

  const { sessionId } = req.params;

  const analytics = await LiveSessionService.getSessionAnalytics(sessionId, req.user.userId);

  ApiResponse.success(res, 'Session analytics fetched successfully', analytics);
});