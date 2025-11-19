import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { ApiResponse } from '../utils/apiResponse';
import { CourseService } from '../services/courseService';
// import { createCourseSchema, updateCourseSchema, createLectureSchema, updateLectureSchema } from '../validations/course'; // Comment out for now

// Import the extended Request type
import '../types/express';

export const createCourse = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    return ApiResponse.error(res, 'User not authenticated', 401);
  }

  const { title, description, price, discountPrice, level, category, tags, thumbnail } = req.body;

  const course = await CourseService.createCourse(req.user.userId, {
    title,
    description,
    price: parseFloat(price),
    discountPrice: discountPrice ? parseFloat(discountPrice) : undefined,
    level,
    category,
    tags: tags || [],
    thumbnail: thumbnail || null, // Add thumbnail support
  });

  ApiResponse.success(res, 'Course created successfully', { course }, 201);
});

export const getInstructorCourses = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    return ApiResponse.error(res, 'User not authenticated', 401);
  }

  const courses = await CourseService.getInstructorCourses(req.user.userId);

  ApiResponse.success(res, 'Courses fetched successfully', { courses });
});

export const getCourse = asyncHandler(async (req: Request, res: Response) => {
  const { courseId } = req.params;

  const course = await CourseService.getCourseById(courseId);

  if (!course) {
    return ApiResponse.error(res, 'Course not found', 404);
  }

  // If user is not enrolled and course is not published, restrict access
  if (!course.isPublished && course.instructorId !== req.user!.userId && req.user!.role !== 'ADMIN') {
    return ApiResponse.error(res, 'Course not available', 403);
  }

  ApiResponse.success(res, 'Course fetched successfully', { course });
});

export const getPublishedCourses = asyncHandler(async (req: Request, res: Response) => {
  const { category, level, search, page = 1, limit = 10 } = req.query;

  const result = await CourseService.getPublishedCourses({
    category: category as string,
    level: level as string,
    search: search as string,
    page: parseInt(page as string),
    limit: parseInt(limit as string),
  });
  console.log(result);
  

  ApiResponse.success(res, 'Courses fetched successfully', result);
});

export const updateCourse = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    return ApiResponse.error(res, 'User not authenticated', 401);
  }

  const { courseId } = req.params;

  // TEMPORARY: Remove validation for now
  // const validationResult = updateCourseSchema.safeParse(req.body);
  // if (!validationResult.success) {
  //   return ApiResponse.error(res, 'Validation failed', 400, validationResult.error.issues);
  // }

  const course = await CourseService.updateCourse(courseId, req.user.userId, req.body);

  ApiResponse.success(res, 'Course updated successfully', { course });
});

export const addLecture = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    return ApiResponse.error(res, 'User not authenticated', 401);
  }

  const { courseId } = req.params;

  // TEMPORARY: Remove validation for now
  // const validationResult = createLectureSchema.safeParse(req.body);
  // if (!validationResult.success) {
  //   return ApiResponse.error(res, 'Validation failed', 400, validationResult.error.issues);
  // }

  const lecture = await CourseService.addLecture(courseId, req.user.userId, req.body);

  ApiResponse.success(res, 'Lecture added successfully', { lecture }, 201);
});

export const updateLecture = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    return ApiResponse.error(res, 'User not authenticated', 401);
  }

  const { lectureId } = req.params;

  // TEMPORARY: Remove validation for now
  // const validationResult = updateLectureSchema.safeParse(req.body);
  // if (!validationResult.success) {
  //   return ApiResponse.error(res, 'Validation failed', 400, validationResult.error.issues);
  // }

  const lecture = await CourseService.updateLecture(lectureId, req.user.userId, req.body);

  ApiResponse.success(res, 'Lecture updated successfully', { lecture });
});

export const togglePublish = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    return ApiResponse.error(res, 'User not authenticated', 401);
  }

  const { courseId } = req.params;
  const { publish } = req.body;

  const course = await CourseService.toggleCoursePublish(courseId, req.user.userId, publish);

  ApiResponse.success(res, `Course ${publish ? 'published' : 'unpublished'} successfully`, { course });
});

export const getCourseAnalytics = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    return ApiResponse.error(res, 'User not authenticated', 401);
  }

  const { courseId } = req.params;

  const analytics = await CourseService.getCourseAnalytics(courseId, req.user.userId);

  ApiResponse.success(res, 'Analytics fetched successfully', analytics);
});