import { AccessToken } from 'livekit-server-sdk';
import liveKitConfig from '../config/livekit';
import prisma from '../config/prisma';

export class LiveSessionService {
  // Generate access token for LiveKit room
  static generateToken(roomName: string, participantName: string, participantIdentity: string, role: 'HOST' | 'SPEAKER' | 'LISTENER') {
    const at = new AccessToken(
      liveKitConfig.apiKey,
      liveKitConfig.apiSecret,
      {
        identity: participantIdentity,
        name: participantName,
        ttl: 2 * 60 * 60, // 2 hours
      }
    );

    // Convert our role to LiveKit permissions
    const canPublish = role === 'HOST' || role === 'SPEAKER';
    const isHost = role === 'HOST';

    at.addGrant({
      roomJoin: true,
      room: roomName,
      canPublish,
      canSubscribe: true,
      canPublishData: true,
      canUpdateOwnMetadata: true,
      roomAdmin: isHost,
    });

    return at.toJwt();
  }

  // Create a new live session
  static async createLiveSession(instructorId: string, sessionData: any) {
    const roomId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const session = await prisma.liveSession.create({
      data: {
        ...sessionData,
        instructorId,
        roomId,
        status: 'SCHEDULED',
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
        course: {
          select: {
            id: true,
            title: true,
            thumbnail: true,
          },
        },
      },
    });

    return session;
  }

  // Get instructor's live sessions
  static async getInstructorSessions(instructorId: string) {
    return await prisma.liveSession.findMany({
      where: { instructorId },
      include: {
        course: {
          select: {
            id: true,
            title: true,
          },
        },
        _count: {
          select: {
            participants: true,
          },
        },
      },
      orderBy: { scheduledAt: 'desc' },
    });
  }

  // Get upcoming live sessions for students
  static async getUpcomingSessions(userId?: string) {
    const where: any = {
      status: 'SCHEDULED',
      scheduledAt: {
        gte: new Date(),
      },
    };

    // If user is provided, only show sessions from courses they're enrolled in
    if (userId) {
      where.OR = [
        { course: { enrollments: { some: { userId } } } },
        { courseId: null }, // Public sessions without course association
      ];
    }

    const sessions = await prisma.liveSession.findMany({
      where,
      include: {
        instructor: {
          select: {
            id: true,
            name: true,
            avatar: true,
            instructorProfile: true,
          },
        },
        course: {
          select: {
            id: true,
            title: true,
            thumbnail: true,
          },
        },
        _count: {
          select: {
            participants: true,
          },
        },
      },
      orderBy: { scheduledAt: 'asc' },
    });

    return sessions;
  }

  // Get session details with participants
  static async getSessionDetails(sessionId: string, userId?: string) {
    const session = await prisma.liveSession.findUnique({
      where: { id: sessionId },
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
        course: {
          select: {
            id: true,
            title: true,
            description: true,
            thumbnail: true,
          },
        },
        participants: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                avatar: true,
              },
            },
          },
          orderBy: { joinedAt: 'desc' },
        },
      },
    });

    if (!session) {
      throw new Error('Session not found');
    }

    // Check if user can access this session
    if (userId && session.courseId) {
      const isEnrolled = await prisma.enrollment.findUnique({
        where: {
          userId_courseId: {
            userId,
            courseId: session.courseId,
          },
        },
      });

      if (!isEnrolled && session.instructorId !== userId) {
        throw new Error('You are not enrolled in this course');
      }
    }

    return session;
  }

  // Join a live session
  static async joinSession(sessionId: string, userId: string, userName: string, role: 'HOST' | 'SPEAKER' | 'LISTENER' = 'LISTENER') {
    const session = await this.getSessionDetails(sessionId, userId);

    // Check if session has started or is scheduled
    const now = new Date();
    if (session.status === 'ENDED' || session.status === 'CANCELLED') {
      throw new Error('This session has ended or was cancelled');
    }

    // Update session status to LIVE if it's scheduled and time has come
    if (session.status === 'SCHEDULED' && session.scheduledAt <= now) {
      await prisma.liveSession.update({
        where: { id: sessionId },
        data: { status: 'LIVE' },
      });
      session.status = 'LIVE';
    }

    // Add participant to session
    const participant = await prisma.liveSessionParticipant.upsert({
      where: {
        sessionId_userId: {
          sessionId,
          userId,
        },
      },
      create: {
        sessionId,
        userId,
        role,
        joinedAt: new Date(),
      },
      update: {
        role,
        joinedAt: new Date(),
        leftAt: null,
      },
    });

    // Generate LiveKit token
    const token = this.generateToken(
      session.roomId!,
      userName,
      userId,
      role
    );

    return {
      session,
      participant,
      token,
      roomName: session.roomId,
    };
  }

  // Leave a live session
  static async leaveSession(sessionId: string, userId: string) {
    const participant = await prisma.liveSessionParticipant.update({
      where: {
        sessionId_userId: {
          sessionId,
          userId,
        },
      },
      data: {
        leftAt: new Date(),
      },
    });

    return participant;
  }

  // End a live session
  static async endSession(sessionId: string, instructorId: string, recordingUrl?: string) {
    const session = await prisma.liveSession.findFirst({
      where: {
        id: sessionId,
        instructorId,
      },
    });

    if (!session) {
      throw new Error('Session not found or access denied');
    }

    const updatedSession = await prisma.liveSession.update({
      where: { id: sessionId },
      data: {
        status: 'ENDED',
        recordingUrl,
      },
      include: {
        participants: {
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
      },
    });

    return updatedSession;
  }

  // Get session analytics
  static async getSessionAnalytics(sessionId: string, instructorId: string) {
    const session = await prisma.liveSession.findFirst({
      where: {
        id: sessionId,
        instructorId,
      },
      include: {
        participants: {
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
        course: {
          select: {
            id: true,
            title: true,
          },
        },
      },
    });

    if (!session) {
      throw new Error('Session not found or access denied');
    }

    const totalParticipants = session.participants.length;
    const averageTimeInSession = session.participants.reduce((acc, participant) => {
      const joinTime = new Date(participant.joinedAt).getTime();
      const leaveTime = participant.leftAt ? new Date(participant.leftAt).getTime() : new Date().getTime();
      return acc + (leaveTime - joinTime);
    }, 0) / (totalParticipants * 1000 * 60); // Convert to minutes

    return {
      session: {
        id: session.id,
        title: session.title,
        scheduledAt: session.scheduledAt,
        duration: session.duration,
        status: session.status,
      },
      analytics: {
        totalParticipants,
        averageTimeInSession: Math.round(averageTimeInSession),
        participants: session.participants.map(p => ({
          user: p.user,
          joinedAt: p.joinedAt,
          leftAt: p.leftAt,
          timeInSession: p.leftAt 
            ? (new Date(p.leftAt).getTime() - new Date(p.joinedAt).getTime()) / (1000 * 60)
            : (new Date().getTime() - new Date(p.joinedAt).getTime()) / (1000 * 60),
        })),
      },
    };
  }
}