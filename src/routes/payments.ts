import express from 'express';
import {
  createPaymentOrder,
  verifyPayment,
  getUserEnrollments,
  getCourseProgress,
  updateLectureProgress,
  getInstructorEarnings,
} from '../controllers/paymentController';
import { authenticate, authorize } from '../middleware/auth';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// Student routes
router.post('/create-order', createPaymentOrder);
router.post('/verify', verifyPayment);
router.get('/enrollments', getUserEnrollments);
router.get('/course-progress/:courseId', getCourseProgress);
router.patch('/lecture-progress/:lectureId', updateLectureProgress);

// Instructor routes
router.get('/instructor/earnings', authorize('INSTRUCTOR', 'ADMIN'), getInstructorEarnings);

export default router;