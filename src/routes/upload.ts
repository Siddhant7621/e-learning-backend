import express from 'express';
import {
  uploadCourseThumbnail,
  uploadLectureVideo,
  uploadProfilePicture,
  deleteUploadedFile,
} from '../controllers/uploadController';
import { authenticate, authorize } from '../middleware/auth';
import { uploadImage, uploadVideo } from '../middleware/upload';

const router = express.Router();

// All upload routes require authentication
router.use(authenticate);

router.post('/thumbnail', uploadImage, uploadCourseThumbnail);
router.post('/lecture-video', uploadVideo, uploadLectureVideo);
router.post('/profile-picture', uploadImage, uploadProfilePicture);
router.delete('/file', deleteUploadedFile);

export default router;