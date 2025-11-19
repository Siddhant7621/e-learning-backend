import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';

// Routes
import authRoutes from './routes/auth';
import userRoutes from './routes/users';
import courseRoutes from './routes/courses';
import uploadRoutes from './routes/upload';
import paymentRoutes from './routes/payments';
import liveSessionRoutes from './routes/live-sessions';


// Middleware
import errorHandler from './middleware/errorHandler';
import notFound from './middleware/notFound';

dotenv.config();

const app = express();

// Security Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));

// Body Parsing Middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Logging
app.use(morgan('combined'));

// Health Check
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Server is running healthy!',
    timestamp: new Date().toISOString()
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/upload', uploadRoutes); // Add this line
app.use('/api/payments', paymentRoutes);
app.use('/api/live-sessions', liveSessionRoutes);

// Error Handling Middleware
app.use(notFound);
app.use(errorHandler);

export default app;