import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { ApiResponse } from '../utils/apiResponse';
import { FileUploadService } from '../utils/fileUpload';

export const uploadCourseThumbnail = asyncHandler(async (req: Request, res: Response) => {
  if (!req.file) {
    return ApiResponse.error(res, 'No file uploaded', 400);
  }

  if (!req.file.mimetype.startsWith('image/')) {
    return ApiResponse.error(res, 'Only image files are allowed for thumbnails', 400);
  }

  const { url, publicId } = await FileUploadService.uploadImage(req.file, 'thumbnails');

  ApiResponse.success(res, 'Thumbnail uploaded successfully', {
    url,
    publicId,
    type: 'image',
  });
});

export const uploadLectureVideo = asyncHandler(async (req: Request, res: Response) => {
  if (!req.file) {
    return ApiResponse.error(res, 'No file uploaded', 400);
  }

  if (!req.file.mimetype.startsWith('video/')) {
    return ApiResponse.error(res, 'Only video files are allowed for lectures', 400);
  }

  const { url, publicId, duration } = await FileUploadService.uploadVideo(req.file, 'lectures');

  ApiResponse.success(res, 'Video uploaded successfully', {
    url,
    publicId,
    duration,
    type: 'video',
  });
});

export const uploadProfilePicture = asyncHandler(async (req: Request, res: Response) => {
  if (!req.file) {
    return ApiResponse.error(res, 'No file uploaded', 400);
  }

  if (!req.file.mimetype.startsWith('image/')) {
    return ApiResponse.error(res, 'Only image files are allowed for profile pictures', 400);
  }

  const { url, publicId } = await FileUploadService.uploadImage(req.file, 'profiles');

  ApiResponse.success(res, 'Profile picture uploaded successfully', {
    url,
    publicId,
    type: 'image',
  });
});

export const deleteUploadedFile = asyncHandler(async (req: Request, res: Response) => {
  const { publicId, resourceType } = req.body;

  if (!publicId) {
    return ApiResponse.error(res, 'Public ID is required', 400);
  }

  await FileUploadService.deleteFile(publicId, resourceType as 'image' | 'video');

  ApiResponse.success(res, 'File deleted successfully');
});