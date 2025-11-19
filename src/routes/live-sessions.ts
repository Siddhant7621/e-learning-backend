import express from 'express';
import {
  createLiveSession,
  getInstructorSessions,
  getUpcomingSessions,
  getSessionDetails,
  joinSession,
  leaveSession,
  endSession,
  getSessionAnalytics,
} from '../controllers/liveSessionController';
import { authenticate, authorize } from '../middleware/auth';

const router = express.Router();

// Public routes
router.get('/upcoming', getUpcomingSessions);
router.get('/:sessionId', getSessionDetails);

// Protected routes
router.use(authenticate);

// Student routes
router.post('/:sessionId/join', joinSession);
router.post('/:sessionId/leave', leaveSession);

// Instructor routes
router.post('/', authorize('INSTRUCTOR', 'ADMIN'), createLiveSession);
router.get('/instructor/sessions', authorize('INSTRUCTOR', 'ADMIN'), getInstructorSessions);
router.post('/:sessionId/end', authorize('INSTRUCTOR', 'ADMIN'), endSession);
router.get('/:sessionId/analytics', authorize('INSTRUCTOR', 'ADMIN'), getSessionAnalytics);

export default router;