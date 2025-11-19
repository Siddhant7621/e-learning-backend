import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../src/utils/hash';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting seed...');

  // Clear existing data
  await prisma.liveSessionParticipant.deleteMany();
  await prisma.liveSession.deleteMany();
  await prisma.userProgress.deleteMany();
  await prisma.enrollment.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.review.deleteMany();
  await prisma.lecture.deleteMany();
  await prisma.course.deleteMany();
  await prisma.instructorProfile.deleteMany();
  await prisma.user.deleteMany();

  // Create Admin User
  const adminPassword = await hashPassword('admin123');
  const admin = await prisma.user.create({
    data: {
      email: 'admin@elearning.com',
      password: adminPassword,
      name: 'Admin User',
      role: 'ADMIN',
    },
  });

  // Create Instructor Users
  const instructor1Password = await hashPassword('instructor123');
  const instructor1 = await prisma.user.create({
    data: {
      email: 'instructor1@elearning.com',
      password: instructor1Password,
      name: 'John Doe',
      role: 'INSTRUCTOR',
      instructorProfile: {
        create: {
          bio: 'Full-stack developer with 10+ years of experience',
          expertise: ['JavaScript', 'React', 'Node.js', 'TypeScript'],
          website: 'https://johndoe.dev',
          socialLinks: {
            youtube: 'https://youtube.com/johndoe',
            twitter: 'https://twitter.com/johndoe',
            linkedin: 'https://linkedin.com/in/johndoe',
          },
        },
      },
    },
  });

  const instructor2Password = await hashPassword('instructor123');
  const instructor2 = await prisma.user.create({
    data: {
      email: 'instructor2@elearning.com',
      password: instructor2Password,
      name: 'Jane Smith',
      role: 'INSTRUCTOR',
      instructorProfile: {
        create: {
          bio: 'Data scientist and AI specialist',
          expertise: ['Python', 'Machine Learning', 'Data Analysis', 'AI'],
          website: 'https://janesmith.ai',
        },
      },
    },
  });

  // Create Student Users
  const student1Password = await hashPassword('student123');
  const student1 = await prisma.user.create({
    data: {
      email: 'student1@elearning.com',
      password: student1Password,
      name: 'Alice Johnson',
      role: 'STUDENT',
    },
  });

  const student2Password = await hashPassword('student123');
  const student2 = await prisma.user.create({
    data: {
      email: 'student2@elearning.com',
      password: student2Password,
      name: 'Bob Wilson',
      role: 'STUDENT',
    },
  });

  // Create Courses
  const webDevCourse = await prisma.course.create({
    data: {
      title: 'Complete Web Development Bootcamp 2024',
      description: 'Learn web development from scratch. HTML, CSS, JavaScript, React, Node.js, and more! Build real projects and become a full-stack developer.',
      price: 2999,
      discountPrice: 1999,
      level: 'BEGINNER',
      category: 'Web Development',
      tags: ['javascript', 'react', 'nodejs', 'fullstack'],
      instructorId: instructor1.id,
      isPublished: true,
      isFeatured: true,
      totalHours: 45.5,
      lectures: {
        create: [
          {
            title: 'Introduction to Web Development',
            description: 'Get started with web development basics',
            videoUrl: 'https://example.com/video1',
            duration: 1200, // 20 minutes
            position: 1,
            isPreview: true,
          },
          {
            title: 'HTML5 Fundamentals',
            description: 'Learn modern HTML5 features',
            videoUrl: 'https://example.com/video2',
            duration: 1800, // 30 minutes
            position: 2,
            isPreview: true,
          },
          {
            title: 'CSS3 and Responsive Design',
            description: 'Master CSS3 and responsive web design',
            videoUrl: 'https://example.com/video3',
            duration: 2400, // 40 minutes
            position: 3,
            isPreview: false,
          },
        ],
      },
    },
  });

  const pythonCourse = await prisma.course.create({
    data: {
      title: 'Python for Data Science and Machine Learning',
      description: 'Master Python programming for data analysis, visualization, and machine learning. Hands-on projects with real datasets.',
      price: 3499,
      level: 'INTERMEDIATE',
      category: 'Data Science',
      tags: ['python', 'machine-learning', 'data-science', 'ai'],
      instructorId: instructor2.id,
      isPublished: true,
      totalHours: 38.0,
      lectures: {
        create: [
          {
            title: 'Python Basics for Data Science',
            description: 'Python fundamentals for data analysis',
            videoUrl: 'https://example.com/video4',
            duration: 1500, // 25 minutes
            position: 1,
            isPreview: true,
          },
          {
            title: 'NumPy and Pandas Mastery',
            description: 'Data manipulation with NumPy and Pandas',
            videoUrl: 'https://example.com/video5',
            duration: 2100, // 35 minutes
            position: 2,
            isPreview: true,
          },
        ],
      },
    },
  });

  const unpublishedCourse = await prisma.course.create({
    data: {
      title: 'Advanced React Patterns (Coming Soon)',
      description: 'Advanced React patterns and performance optimization',
      price: 2499,
      level: 'ADVANCED',
      category: 'Web Development',
      tags: ['react', 'javascript', 'advanced'],
      instructorId: instructor1.id,
      isPublished: false,
      totalHours: 25.0,
    },
  });

  // Create Enrollments and Payments
  await prisma.enrollment.create({
    data: {
      userId: student1.id,
      courseId: webDevCourse.id,
      progress: 33.33,
      completed: false,
    },
  });

  await prisma.payment.create({
    data: {
      amount: 1999,
      currency: 'INR',
      status: 'CAPTURED',
      razorpayOrderId: 'order_test_123',
      razorpayPaymentId: 'pay_test_123',
      userId: student1.id,
      courseId: webDevCourse.id,
    },
  });

  await prisma.enrollment.create({
    data: {
      userId: student2.id,
      courseId: pythonCourse.id,
      progress: 50.0,
      completed: false,
    },
  });

  await prisma.payment.create({
    data: {
      amount: 3499,
      currency: 'INR',
      status: 'CAPTURED',
      razorpayOrderId: 'order_test_456',
      razorpayPaymentId: 'pay_test_456',
      userId: student2.id,
      courseId: pythonCourse.id,
    },
  });

  // Create User Progress
  await prisma.userProgress.create({
    data: {
      userId: student1.id,
      lectureId: webDevCourse.lectures[0].id,
      courseId: webDevCourse.id,
      isCompleted: true,
      watchedAt: new Date(),
    },
  });

  await prisma.userProgress.create({
    data: {
      userId: student1.id,
      lectureId: webDevCourse.lectures[1].id,
      courseId: webDevCourse.id,
      isCompleted: true,
      watchedAt: new Date(),
    },
  });

  // Create Reviews
  await prisma.review.create({
    data: {
      rating: 5,
      comment: 'Amazing course! The instructor explains complex topics in a simple way.',
      userId: student1.id,
      courseId: webDevCourse.id,
    },
  });

  await prisma.review.create({
    data: {
      rating: 4,
      comment: 'Great content, but could use more practical examples.',
      userId: student2.id,
      courseId: pythonCourse.id,
    },
  });

  // Create Live Sessions
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);

  const liveSession = await prisma.liveSession.create({
    data: {
      title: 'Live Q&A: Web Development Career Guidance',
      description: 'Get your questions answered about web development careers, interviews, and latest trends.',
      scheduledAt: tomorrow,
      duration: 60, // 1 hour
      status: 'SCHEDULED',
      instructorId: instructor1.id,
      courseId: webDevCourse.id,
      roomId: 'session_12345',
    },
  });

  console.log('✅ Seed completed successfully!');
  console.log('📧 Test Users Created:');
  console.log('   Admin:', admin.email, '(password: admin123)');
  console.log('   Instructor 1:', instructor1.email, '(password: instructor123)');
  console.log('   Instructor 2:', instructor2.email, '(password: instructor123)');
  console.log('   Student 1:', student1.email, '(password: student123)');
  console.log('   Student 2:', student2.email, '(password: student123)');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });