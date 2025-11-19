import multer from 'multer';
import { Request } from 'express';

// Configure multer for memory storage
const storage = multer.memoryStorage();

const fileFilter = (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  // Check file types
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else if (file.mimetype.startsWith('video/')) {
    // Limit video size to 500MB
    if (file.size > 500 * 1024 * 1024) {
      cb(new Error('Video file too large. Maximum size is 500MB.'));
    } else {
      cb(null, true);
    }
  } else {
    cb(new Error('Only image and video files are allowed!'));
  }
};

export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 500 * 1024 * 1024, // 500MB limit
  },
});

// Specific middleware for different upload types
export const uploadImage = upload.single('image');
export const uploadVideo = upload.single('video');
export const uploadMultiple = upload.array('files', 5); // Max 5 files