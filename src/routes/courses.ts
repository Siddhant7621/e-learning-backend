import express from 'express';
import {
  createCourse,
  getInstructorCourses,
  getCourse,
  getPublishedCourses,
  updateCourse,
  addLecture,
  updateLecture,
  togglePublish,
  getCourseAnalytics,
} from '../controllers/courseController';
import { authenticate, authorize } from '../middleware/auth';

const router = express.Router();

// Public routes
router.get('/published', getPublishedCourses);
router.get('/:courseId', getCourse);

// Protected routes
router.use(authenticate);

// Instructor only routes
router.post('/', authorize('INSTRUCTOR', 'ADMIN'), createCourse);
router.get('/instructor/my-courses', authorize('INSTRUCTOR', 'ADMIN'), getInstructorCourses);
router.put('/:courseId', authorize('INSTRUCTOR', 'ADMIN'), updateCourse);
router.post('/:courseId/lectures', authorize('INSTRUCTOR', 'ADMIN'), addLecture);
router.put('/lectures/:lectureId', authorize('INSTRUCTOR', 'ADMIN'), updateLecture);
router.patch('/:courseId/publish', authorize('INSTRUCTOR', 'ADMIN'), togglePublish);
router.get('/:courseId/analytics', authorize('INSTRUCTOR', 'ADMIN'), getCourseAnalytics);

export default router;