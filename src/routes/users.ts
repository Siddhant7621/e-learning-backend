import express from 'express';
import { 
  getUserProfile, 
  updateUserProfile, 
  becomeInstructor 
} from '../controllers/userController';
import { authenticate, authorize } from '../middleware/auth';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

router.get('/profile', getUserProfile);
router.put('/profile', updateUserProfile);
router.post('/become-instructor', becomeInstructor);

export default router;