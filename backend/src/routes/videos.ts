import { Router } from 'express';
import { body, query } from 'express-validator';
import multer from 'multer';
import videoController from '../controllers/videoController';
import { authenticate } from '../middleware/auth';
import { requireRole } from '../middleware/rbac';
import { validate } from '../middleware/validate';
import { uploadLimiter } from '../middleware/rateLimiter';
import { UserRole } from '../types';

const router = Router();

// All video routes require authentication
router.use(authenticate);

// Configure multer for chunk uploads (stored in memory)
const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 50 * 1024 * 1024, // 50MB max per chunk
    },
});

// GET /videos - List videos
router.get(
    '/',
    validate([
        query('page').optional().isInt({ min: 1 }),
        query('limit').optional().isInt({ min: 1, max: 100 }),
        query('search').optional().trim(),
        query('status').optional().isIn(['uploading', 'ready', 'deleted', 'failed']),
    ]),
    videoController.listVideos.bind(videoController)
);

// GET /videos/storage/stats - Get current user's storage stats
router.get(
    '/storage/stats',
    videoController.getStorageStats.bind(videoController)
);

// POST /videos/upload/init - Initialize upload
router.post(
    '/upload/init',
    uploadLimiter,
    requireRole(UserRole.UPLOADER, UserRole.ADMIN),
    validate([
        body('fileName').notEmpty().trim().withMessage('File name is required'),
        body('fileSize').isInt({ min: 1 }).withMessage('File size must be a positive integer'),
        body('mimeType').notEmpty().withMessage('MIME type is required'),
        body('title').optional().trim().isLength({ min: 1, max: 500 }),
    ]),
    videoController.initUpload.bind(videoController)
);

// PUT /videos/upload/:id/chunk - Upload a chunk
router.put(
    '/upload/:id/chunk',
    requireRole(UserRole.UPLOADER, UserRole.ADMIN),
    upload.single('chunk'),
    videoController.uploadChunk.bind(videoController)
);

// GET /videos/upload/:id/status - Get upload session status
router.get(
    '/upload/:id/status',
    requireRole(UserRole.UPLOADER, UserRole.ADMIN),
    videoController.getUploadStatus.bind(videoController)
);

// POST /videos/upload/:id/complete - Complete upload
router.post(
    '/upload/:id/complete',
    requireRole(UserRole.UPLOADER, UserRole.ADMIN),
    videoController.completeUpload.bind(videoController)
);

// DELETE /videos/upload/:id/abort - Abort upload
router.delete(
    '/upload/:id/abort',
    requireRole(UserRole.UPLOADER, UserRole.ADMIN),
    videoController.abortUpload.bind(videoController)
);

// GET /videos/:id - Get video details
router.get('/:id', videoController.getVideo.bind(videoController));

// DELETE /videos/:id - Soft delete video
router.delete(
    '/:id',
    requireRole(UserRole.UPLOADER, UserRole.ADMIN),
    videoController.deleteVideo.bind(videoController)
);

export default router;
