import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { generalLimiter } from './middleware/rateLimiter';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import logger from './utils/logger';
import config from './config';

// Route imports
import authRoutes from './routes/auth';
import videoRoutes from './routes/videos';
import adminRoutes from './routes/admin';
import healthRoutes from './routes/health';

const app = express();

// ============================================
// Security Middleware
// ============================================
app.use(helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false, // Managed by frontend
}));

app.use(cors({
    origin: config.frontendUrl,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    maxAge: 86400,
}));

// ============================================
// Body Parsing
// ============================================
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// ============================================
// Request Logging
// ============================================
app.use((req, _res, next) => {
    logger.info(`${req.method} ${req.path}`, {
        ip: req.ip,
        userAgent: req.get('User-Agent'),
    });
    next();
});

// ============================================
// Rate Limiting
// ============================================
app.use('/api', generalLimiter);

// ============================================
// Routes
// ============================================
app.use('/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/videos', videoRoutes);
app.use('/api/admin', adminRoutes);

// ============================================
// Swagger / OpenAPI docs
// ============================================
// Simple API info endpoint
app.get('/api', (_req, res) => {
    res.json({
        success: true,
        message: 'Video Upload Platform API',
        version: '1.0.0',
        endpoints: {
            auth: '/api/auth',
            videos: '/api/videos',
            admin: '/api/admin',
            health: '/health',
        },
    });
});

// ============================================
// Error Handling
// ============================================
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
