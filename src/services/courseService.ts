import prisma from '../config/prisma';
import { Prisma } from '@prisma/client';

export class CourseService {
  // Create new course
  static async createCourse(instructorId: string, courseData: any) {
    return await prisma.course.create({
      data: {
        ...courseData,
        instructorId,
      },
      include: {
        instructor: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
          },
        },
        lectures: true,
      },
    });
  }

  // Get instructor's courses
  static async getInstructorCourses(instructorId: string) {
    return await prisma.course.findMany({
      where: { instructorId },
      include: {
        lectures: true,
        enrollments: true,
        reviews: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // Get single course with details
  static async getCourseById(courseId: string) {
    return await prisma.course.findUnique({
      where: { id: courseId },
      include: {
        instructor: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
            instructorProfile: true,
          },
        },
        lectures: {
          orderBy: { position: 'asc' },
        },
        enrollments: {
          select: {
            id: true,
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
        reviews: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                avatar: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
        _count: {
          select: {
            enrollments: true,
            reviews: true,
            lectures: true,
          },
        },
      },
    });
  }

  // Get all published courses (for students)
  static async getPublishedCourses(filters: {
    category?: string;
    level?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const { category, level, search, page = 1, limit = 10 } = filters;
    const skip = (page - 1) * limit;

    // Build where clause with proper Prisma types
    const where: Prisma.CourseWhereInput = {
      isPublished: true,
      ...(category && { category }),
      ...(level && { level: level as any }), // Cast to any to avoid type issues
      ...(search && {
        OR: [
          { title: { contains: search, mode: 'insensitive' as Prisma.QueryMode } },
          { description: { contains: search, mode: 'insensitive' as Prisma.QueryMode } },
          { tags: { has: search } },
        ],
      }),
    };

    const [courses, total] = await Promise.all([
      prisma.course.findMany({
        where,
        include: {
          instructor: {
            select: {
              id: true,
              name: true,
              avatar: true,
            },
          },
          _count: {
            select: {
              enrollments: true,
              reviews: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.course.count({ where }),
    ]);

    return {
      courses,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  // Update course
  static async updateCourse(courseId: string, instructorId: string, updateData: any) {
    return await prisma.course.update({
      where: {
        id: courseId,
        instructorId, // Ensure instructor owns the course
      },
      data: updateData,
      include: {
        instructor: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        lectures: true,
      },
    });
  }

  // Add lecture to course
  static async addLecture(courseId: string, instructorId: string, lectureData: any) {
    // Verify course ownership
    const course = await prisma.course.findFirst({
      where: { id: courseId, instructorId },
    });

    if (!course) {
      throw new Error('Course not found or access denied');
    }

    return await prisma.lecture.create({
      data: {
        ...lectureData,
        courseId,
      },
    });
  }

  // Update lecture
  static async updateLecture(lectureId: string, instructorId: string, updateData: any) {
    const lecture = await prisma.lecture.findFirst({
      where: {
        id: lectureId,
        course: {
          instructorId,
        },
      },
    });

    if (!lecture) {
      throw new Error('Lecture not found or access denied');
    }

    return await prisma.lecture.update({
      where: { id: lectureId },
      data: updateData,
    });
  }

  // Publish/unpublish course
  static async toggleCoursePublish(courseId: string, instructorId: string, publish: boolean) {
    return await prisma.course.update({
      where: {
        id: courseId,
        instructorId,
      },
      data: {
        isPublished: publish,
      },
    });
  }

  // Get course analytics for instructor
  static async getCourseAnalytics(courseId: string, instructorId: string) {
    const course = await prisma.course.findFirst({
      where: {
        id: courseId,
        instructorId,
      },
      include: {
        enrollments: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
        reviews: true,
        lectures: {
          include: {
            userProgress: {
              select: {
                userId: true,
                isCompleted: true,
              },
            },
          },
        },
        _count: {
          select: {
            enrollments: true,
            reviews: true,
            lectures: true,
          },
        },
      },
    });

    if (!course) {
      throw new Error('Course not found or access denied');
    }

    // Calculate completion rates
    const totalStudents = course.enrollments.length;
    const totalLectures = course.lectures.length;

    const studentProgress = course.enrollments.map(enrollment => {
      const completedLectures = course.lectures.filter(lecture =>
        lecture.userProgress.some(progress => 
          progress.userId === enrollment.userId && progress.isCompleted
        )
      ).length;

      const progress = totalLectures > 0 ? (completedLectures / totalLectures) * 100 : 0;

      return {
        student: enrollment.user,
        progress,
        completedLectures,
        totalLectures,
      };
    });

    const averageRating = course.reviews.length > 0 
      ? course.reviews.reduce((sum, review) => sum + review.rating, 0) / course.reviews.length
      : 0;

    return {
      course: {
        id: course.id,
        title: course.title,
        totalStudents,
        totalLectures,
        averageRating,
        totalReviews: course.reviews.length,
      },
      studentProgress,
      recentEnrollments: course.enrollments.slice(0, 10),
      recentReviews: course.reviews.slice(0, 5),
    };
  }
}