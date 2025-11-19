import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { ApiResponse } from '../utils/apiResponse';
import { PaymentService } from '../services/paymentService';
import prisma from '../config/prisma';

export const createPaymentOrder = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    return ApiResponse.error(res, 'User not authenticated', 401);
  }

  const { courseId } = req.body;

  if (!courseId) {
    return ApiResponse.error(res, 'Course ID is required', 400);
  }

  // Check if course exists and is published
  const course = await prisma.course.findUnique({
    where: { id: courseId },
  });

  if (!course) {
    return ApiResponse.error(res, 'Course not found', 404);
  }

  if (!course.isPublished) {
    return ApiResponse.error(res, 'Course is not available for purchase', 400);
  }

  // Check if user is already enrolled
  const isEnrolled = await PaymentService.isUserEnrolled(req.user.userId, courseId);
  if (isEnrolled) {
    return ApiResponse.error(res, 'You are already enrolled in this course', 400);
  }

  // Calculate final price (consider discount)
  const finalPrice = course.discountPrice && course.discountPrice > 0 ? course.discountPrice : course.price;

  // Create Razorpay order
  const order = await PaymentService.createOrder(
    finalPrice,
    'INR',
    `course_${courseId}_user_${req.user.userId}`
  );

  // Create pending payment record
  await prisma.payment.create({
    data: {
      amount: finalPrice,
      status: 'PENDING',
      razorpayOrderId: order.id,
      userId: req.user.userId,
      courseId,
    },
  });

  ApiResponse.success(res, 'Payment order created successfully', {
    orderId: order.id,
    amount: order.amount,
    currency: order.currency,
    course: {
      id: course.id,
      title: course.title,
      price: course.price,
      discountPrice: course.discountPrice,
      finalPrice,
    },
  });
});

export const verifyPayment = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    return ApiResponse.error(res, 'User not authenticated', 401);
  }

  const { razorpayOrderId, razorpayPaymentId, razorpaySignature, courseId } = req.body;

  if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature || !courseId) {
    return ApiResponse.error(res, 'Missing required payment details', 400);
  }

  // Verify payment signature
  const isValidSignature = await PaymentService.verifyPayment(
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature
  );

  if (!isValidSignature) {
    return ApiResponse.error(res, 'Payment verification failed', 400);
  }

  // Create enrollment and update payment
  const { enrollment, payment } = await PaymentService.createEnrollment(req.user.userId, courseId, {
    order_id: razorpayOrderId,
    payment_id: razorpayPaymentId,
    signature: razorpaySignature,
    amount: req.body.amount,
    currency: req.body.currency,
  });

  ApiResponse.success(res, 'Payment verified and enrollment successful', {
    enrollment,
    payment,
  });
});

export const getUserEnrollments = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    return ApiResponse.error(res, 'User not authenticated', 401);
  }

  const enrollments = await PaymentService.getUserEnrollments(req.user.userId);

  ApiResponse.success(res, 'Enrollments fetched successfully', { enrollments });
});

export const getCourseProgress = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    return ApiResponse.error(res, 'User not authenticated', 401);
  }

  const { courseId } = req.params;

  const progress = await PaymentService.getCourseProgress(req.user.userId, courseId);

  if (!progress) {
    return ApiResponse.error(res, 'You are not enrolled in this course', 403);
  }

  ApiResponse.success(res, 'Course progress fetched successfully', progress);
});

export const updateLectureProgress = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    return ApiResponse.error(res, 'User not authenticated', 401);
  }

  const { lectureId } = req.params;
  const { isCompleted = true } = req.body;

  // Get lecture details to get courseId
  const lecture = await prisma.lecture.findUnique({
    where: { id: lectureId },
    select: {
      id: true,
      courseId: true,
      course: {
        select: {
          id: true,
        },
      },
    },
  });

  if (!lecture) {
    return ApiResponse.error(res, 'Lecture not found', 404);
  }

  // Check if user is enrolled in the course
  const isEnrolled = await PaymentService.isUserEnrolled(req.user.userId, lecture.courseId);
  if (!isEnrolled) {
    return ApiResponse.error(res, 'You are not enrolled in this course', 403);
  }

  const progress = await PaymentService.updateLectureProgress(
    req.user.userId,
    lectureId,
    lecture.courseId,
    isCompleted
  );

  ApiResponse.success(res, 'Lecture progress updated successfully', { progress });
});

export const getInstructorEarnings = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    return ApiResponse.error(res, 'User not authenticated', 401);
  }

  const earnings = await PaymentService.getInstructorEarnings(req.user.userId);

  ApiResponse.success(res, 'Earnings data fetched successfully', earnings);
});