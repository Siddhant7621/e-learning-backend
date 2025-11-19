import cloudinary from '../config/cloudinary';
import { UploadApiResponse, UploadApiErrorResponse } from 'cloudinary';

export class FileUploadService {
  static async uploadImage(
    file: Express.Multer.File,
    folder: string = 'e-learning'
  ): Promise<{ url: string; publicId: string }> {
    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          resource_type: 'image',
          folder: `e-learning/${folder}`,
          format: 'webp', // Convert to webp for better performance
          quality: 'auto',
        },
        (error: UploadApiErrorResponse | undefined, result: UploadApiResponse | undefined) => {
          if (error) {
            reject(new Error(`Image upload failed: ${error.message}`));
          } else if (result) {
            resolve({
              url: result.secure_url,
              publicId: result.public_id,
            });
          } else {
            reject(new Error('Unknown error during image upload'));
          }
        }
      );

      uploadStream.end(file.buffer);
    });
  }

  static async uploadVideo(
    file: Express.Multer.File,
    folder: string = 'e-learning/videos'
  ): Promise<{ url: string; publicId: string; duration?: number }> {
    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          resource_type: 'video',
          folder: `e-learning/${folder}`,
          chunk_size: 6000000, // 6MB chunks for better upload
        },
        (error: UploadApiErrorResponse | undefined, result: UploadApiResponse | undefined) => {
          if (error) {
            reject(new Error(`Video upload failed: ${error.message}`));
          } else if (result) {
            resolve({
              url: result.secure_url,
              publicId: result.public_id,
              duration: result.duration,
            });
          } else {
            reject(new Error('Unknown error during video upload'));
          }
        }
      );

      uploadStream.end(file.buffer);
    });
  }

  static async deleteFile(publicId: string, resourceType: 'image' | 'video' = 'image'): Promise<void> {
    try {
      await cloudinary.uploader.destroy(publicId, {
        resource_type: resourceType,
      });
    } catch (error) {
      console.error('Error deleting file from Cloudinary:', error);
      throw new Error('Failed to delete file');
    }
  }
}