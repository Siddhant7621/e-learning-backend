import razorpay from '../config/razorpay';
import prisma from '../config/prisma';
import crypto from 'crypto';

// Define types for Razorpay responses
interface RazorpayOrder {
  id: string;
  amount: number;
  currency: string;
  receipt: string;
  status: string;
}

interface PaymentData {
  order_id: string;
  payment_id: string;
  signature: string;
  amount: number;
  currency: string;
}

export class PaymentService {
  // Create Razorpay order
  static async createOrder(amount: number, currency: string = 'INR', receipt?: string): Promise<RazorpayOrder> {
    const options = {
      amount: Math.round(amount * 100), // Convert to paise
      currency,
      receipt: receipt || `receipt_${Date.now()}`,
      payment_capture: 1, // Auto capture payment
    };

    try {
      const order = await razorpay.orders.create(options) as RazorpayOrder;
      return order;
    } catch (error) {
      console.error('Razorpay order creation error:', error);
      throw new Error('Failed to create payment order');
    }
  }

  // Verify payment signature
  static async verifyPayment(razorpayOrderId: string, razorpayPaymentId: string, razorpaySignature: string): Promise<boolean> {
    const body = razorpayOrderId + '|' + razorpayPaymentId;
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET!)
      .update(body.toString())
      .digest('hex');

    return expectedSignature === razorpaySignature;
  }

  // Create enrollment after successful payment
  static async createEnrollment(userId: string, courseId: string, paymentData: PaymentData) {
    // Start a transaction to ensure data consistency
    return await prisma.$transaction(async (tx) => {
      // Create payment record
      const payment = await tx.payment.create({
        data: {
          amount: paymentData.amount / 100, // Convert from paise to rupees
          currency: paymentData.currency,
          status: 'CAPTURED',
          razorpayOrderId: paymentData.order_id,
          razorpayPaymentId: paymentData.payment_id,
          razorpaySignature: paymentData.signature,
          userId,
          courseId,
        },
      });

      // Create enrollment
      const enrollment = await tx.enrollment.create({
        data: {
          userId,
          courseId,
        },
        include: {
          course: {
            include: {
              instructor: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                },
              },
              lectures: {
                orderBy: { position: 'asc' },
                select: {
                  id: true,
                  title: true,
                  position: true,
                  isPreview: true,
                },
              },
            },
          },
        },
      });

      // Update course student count
      await tx.course.update({
        where: { id: courseId },
        data: {
          totalStudents: {
            increment: 1,
          },
        },
      });

      return { payment, enrollment };
    });
  }

  // Get user's enrolled courses
  static async getUserEnrollments(userId: string) {
    return await prisma.enrollment.findMany({
      where: { userId },
      include: {
        course: {
          include: {
            instructor: {
              select: {
                id: true,
                name: true,
                avatar: true,
              },
            },
            lectures: {
              select: {
                id: true,
                title: true,
                duration: true,
                position: true,
              },
            },
            _count: {
              select: {
                lectures: true,
                reviews: true,
              },
            },
          },
        },
      },
      orderBy: { enrolledAt: 'desc' },
    });
  }

  // Check if user is enrolled in a course
  static async isUserEnrolled(userId: string, courseId: string): Promise<boolean> {
    const enrollment = await prisma.enrollment.findUnique({
      where: {
        userId_courseId: {
          userId,
          courseId,
        },
      },
    });

    return !!enrollment;
  }

  // Get course progress for a user
  static async getCourseProgress(userId: string, courseId: string) {
    const [enrollment, completedLectures, totalLectures] = await Promise.all([
      prisma.enrollment.findUnique({
        where: {
          userId_courseId: {
            userId,
            courseId,
          },
        },
      }),
      prisma.userProgress.count({
        where: {
          userId,
          courseId,
          isCompleted: true,
        },
      }),
      prisma.lecture.count({
        where: {
          courseId,
        },
      }),
    ]);

    if (!enrollment) {
      return null;
    }

    const progress = totalLectures > 0 ? (completedLectures / totalLectures) * 100 : 0;
    const isCompleted = progress === 100;

    // Update enrollment progress if changed
    if (enrollment.progress !== progress || enrollment.completed !== isCompleted) {
      await prisma.enrollment.update({
        where: {
          userId_courseId: {
            userId,
            courseId,
          },
        },
        data: {
          progress,
          completed: isCompleted,
        },
      });
    }

    return {
      enrollment: {
        ...enrollment,
        progress,
        completed: isCompleted,
      },
      completedLectures,
      totalLectures,
      progressPercentage: progress,
    };
  }

  // Update lecture progress
  static async updateLectureProgress(
    userId: string,
    lectureId: string,
    courseId: string,
    isCompleted: boolean = true
  ) {
    return await prisma.userProgress.upsert({
      where: {
        userId_lectureId: {
          userId,
          lectureId,
        },
      },
      create: {
        userId,
        lectureId,
        courseId,
        isCompleted,
        watchedAt: isCompleted ? new Date() : null,
      },
      update: {
        isCompleted,
        watchedAt: isCompleted ? new Date() : null,
      },
    });
  }

  // Get instructor earnings
  static async getInstructorEarnings(instructorId: string) {
    const payments = await prisma.payment.findMany({
      where: {
        course: {
          instructorId,
        },
        status: 'CAPTURED',
      },
      include: {
        course: {
          select: {
            id: true,
            title: true,
          },
        },
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    const totalEarnings = payments.reduce((sum, payment) => sum + payment.amount, 0);
    const monthlyEarnings = payments
      .filter(payment => {
        const paymentDate = new Date(payment.createdAt);
        const currentMonth = new Date();
        return (
          paymentDate.getMonth() === currentMonth.getMonth() &&
          paymentDate.getFullYear() === currentMonth.getFullYear()
        );
      })
      .reduce((sum, payment) => sum + payment.amount, 0);

    return {
      totalEarnings,
      monthlyEarnings,
      totalSales: payments.length,
      payments,
    };
  }
}