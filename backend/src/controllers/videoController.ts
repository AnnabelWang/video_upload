import { Response, NextFunction } from 'express';
import { Op } from 'sequelize';
import { Video, UploadSession, User } from '../models';
import { AuthenticatedRequest, VideoStatus, UploadSessionStatus, UserRole, SUPPORTED_VIDEO_TYPES, VIDEO_NAMING_PATTERN } from '../types';
import { AppError } from '../middleware/errorHandler';
import ossService from '../services/ossService';
import storageService from '../services/storageService';
import config from '../config';
import logger from '../utils/logger';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';

class VideoController {
    /**
     * GET /videos
     * List videos with filtering based on user role
     */
    async listVideos(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
        try {
            const page = parseInt(req.query.page as string) || 1;
            const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
            const offset = (page - 1) * limit;
            const search = req.query.search as string;
            const status = req.query.status as VideoStatus;

            const where: any = {
                deletedAt: null,
                status: { [Op.ne]: VideoStatus.DELETED },
            };

            // Non-admin users can only see their own videos or ready videos
            if (req.user!.role === UserRole.VIEWER) {
                where.status = VideoStatus.READY;
            } else if (req.user!.role === UserRole.UPLOADER) {
                where[Op.or] = [
                    { userId: req.user!.id },
                    { status: VideoStatus.READY },
                ];
            }
            // Admin sees everything

            if (status) {
                where.status = status;
            }

            if (search) {
                where.title = { [Op.iLike]: `%${search}%` };
            }

            const { rows: videos, count: total } = await Video.findAndCountAll({
                where,
                include: [
                    {
                        model: User,
                        as: 'user',
                        attributes: ['id', 'name', 'email'],
                    },
                ],
                order: [['createdAt', 'DESC']],
                limit,
                offset,
            });

            res.json({
                success: true,
                data: {
                    videos,
                    pagination: {
                        page,
                        limit,
                        total,
                        totalPages: Math.ceil(total / limit),
                    },
                },
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * POST /videos/upload/init
     * Initialize a chunked upload session
     */
    async initUpload(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
        try {
            const { fileName, fileSize, mimeType, title } = req.body;

            // Validate file type
            if (!SUPPORTED_VIDEO_TYPES.includes(mimeType)) {
                throw new AppError(
                    `Unsupported file type: ${mimeType}. Supported: ${SUPPORTED_VIDEO_TYPES.join(', ')}`,
                    400,
                    'UNSUPPORTED_FORMAT'
                );
            }

            // Validate file size
            if (fileSize > config.upload.maxFileSize) {
                throw new AppError(
                    `File too large. Maximum size: ${config.upload.maxFileSize} bytes`,
                    400,
                    'FILE_TOO_LARGE'
                );
            }

            // Validate file name
            const baseName = path.basename(fileName, path.extname(fileName));
            if (!VIDEO_NAMING_PATTERN.test(baseName)) {
                throw new AppError(
                    'File name contains invalid characters. Use alphanumeric, Chinese, underscore, hyphen, or space only.',
                    400,
                    'INVALID_FILENAME'
                );
            }

            // Generate OSS key
            const ext = path.extname(fileName);
            const ossKey = `videos/${req.user!.id}/${uuidv4()}${ext}`;

            // Calculate chunks
            const chunkSize = config.upload.chunkSize;
            const totalChunks = Math.ceil(fileSize / chunkSize);

            // Init multipart upload on OSS
            const { uploadId } = await ossService.initMultipartUpload(ossKey);

            // Create video record
            const video = await Video.create({
                title: title || baseName,
                userId: req.user!.id,
                fileName,
                fileSize,
                mimeType,
                status: VideoStatus.UPLOADING,
                ossKey,
                ossBucket: config.oss.bucket,
            });

            // Create upload session
            const session = await UploadSession.create({
                videoId: video.id,
                userId: req.user!.id,
                uploadId,
                totalChunks,
                totalSize: fileSize,
                chunkSize,
                status: UploadSessionStatus.ACTIVE,
            });

            logger.info('Upload initialized', {
                userId: req.user!.id,
                videoId: video.id,
                sessionId: session.id,
                totalChunks,
                fileSize,
            });

            res.status(201).json({
                success: true,
                message: 'Upload initialized',
                data: {
                    videoId: video.id,
                    sessionId: session.id,
                    uploadId,
                    chunkSize,
                    totalChunks,
                    ossKey,
                },
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * PUT /videos/upload/:id/chunk
     * Upload a single chunk
     */
    async uploadChunk(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
        try {
            const sessionId = parseInt(req.params.id, 10);
            const chunkIndex = parseInt(req.body.chunkIndex || req.query.chunkIndex as string, 10);

            // Find active session
            const session = await UploadSession.findOne({
                where: {
                    id: sessionId,
                    userId: req.user!.id,
                    status: UploadSessionStatus.ACTIVE,
                },
            });

            if (!session) {
                throw new AppError('Upload session not found or already completed', 404, 'SESSION_NOT_FOUND');
            }

            // Validate chunk index
            if (chunkIndex < 0 || chunkIndex >= session.totalChunks) {
                throw new AppError(`Invalid chunk index: ${chunkIndex}. Must be 0-${session.totalChunks - 1}`, 400, 'INVALID_CHUNK');
            }

            // Check if chunk was already uploaded (for resume)
            const existingParts = session.parts || [];
            const partNumber = chunkIndex + 1; // OSS parts are 1-indexed
            if (existingParts.some(p => p.partNumber === partNumber)) {
                const part = existingParts.find(p => p.partNumber === partNumber)!;
                const progress = Math.round((existingParts.length / session.totalChunks) * 100);

                res.json({
                    success: true,
                    message: 'Chunk already uploaded',
                    data: {
                        chunkIndex,
                        etag: part.etag,
                        progress,
                        uploadedChunks: existingParts.length,
                        totalChunks: session.totalChunks,
                    },
                });
                return;
            }

            // Get the uploaded file
            const file = req.file;
            if (!file) {
                throw new AppError('No file data provided', 400, 'NO_FILE_DATA');
            }

            // Get video to retrieve ossKey
            const video = await Video.findByPk(session.videoId);
            if (!video) {
                throw new AppError('Video not found', 404, 'VIDEO_NOT_FOUND');
            }

            // Upload to OSS with retry logic
            let etag: string = '';
            let retries = 0;
            const maxRetries = config.upload.maxRetries;

            while (retries <= maxRetries) {
                try {
                    const result = await ossService.uploadPart(
                        video.ossKey,
                        session.uploadId,
                        partNumber,
                        file.buffer
                    );
                    etag = result.etag;
                    break;
                } catch (error: any) {
                    retries++;
                    if (retries > maxRetries) {
                        throw new AppError(
                            `Failed to upload chunk after ${maxRetries} retries: ${error.message}`,
                            500,
                            'CHUNK_UPLOAD_FAILED'
                        );
                    }
                    // Exponential backoff with jitter
                    const delay = Math.min(1000 * Math.pow(2, retries) + Math.random() * 1000, 30000);
                    logger.warn('Chunk upload retry', {
                        sessionId,
                        chunkIndex,
                        retry: retries,
                        delay,
                    });
                    await new Promise(resolve => setTimeout(resolve, delay));
                }
            }

            // Update session with the new part
            const updatedParts = [...existingParts, { partNumber, etag }];
            const uploadedChunks = updatedParts.length;
            const progress = Math.round((uploadedChunks / session.totalChunks) * 100);

            await session.update({
                parts: updatedParts,
                uploadedChunks,
            });

            logger.debug('Chunk uploaded', {
                sessionId,
                chunkIndex,
                progress,
                uploadedChunks,
                totalChunks: session.totalChunks,
            });

            res.json({
                success: true,
                data: {
                    chunkIndex,
                    etag,
                    progress,
                    uploadedChunks,
                    totalChunks: session.totalChunks,
                },
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * POST /videos/upload/:id/complete
     * Complete the multipart upload
     */
    async completeUpload(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
        try {
            const sessionId = parseInt(req.params.id, 10);

            const session = await UploadSession.findOne({
                where: {
                    id: sessionId,
                    userId: req.user!.id,
                    status: UploadSessionStatus.ACTIVE,
                },
            });

            if (!session) {
                throw new AppError('Upload session not found', 404, 'SESSION_NOT_FOUND');
            }

            // Verify all chunks are uploaded
            if (session.uploadedChunks < session.totalChunks) {
                throw new AppError(
                    `Upload not complete. ${session.uploadedChunks}/${session.totalChunks} chunks uploaded.`,
                    400,
                    'UPLOAD_INCOMPLETE'
                );
            }

            const video = await Video.findByPk(session.videoId);
            if (!video) {
                throw new AppError('Video not found', 404, 'VIDEO_NOT_FOUND');
            }

            // Complete multipart upload on OSS
            const sortedParts = session.parts
                .sort((a, b) => a.partNumber - b.partNumber)
                .map(p => ({ number: p.partNumber, etag: p.etag }));

            await ossService.completeMultipartUpload(video.ossKey, session.uploadId, sortedParts);

            // Update records
            await session.update({ status: UploadSessionStatus.COMPLETED });
            await video.update({ status: VideoStatus.READY });

            logger.info('Upload completed', {
                userId: req.user!.id,
                videoId: video.id,
                sessionId: session.id,
            });

            res.json({
                success: true,
                message: 'Upload completed successfully',
                data: {
                    videoId: video.id,
                    status: video.status,
                    fileName: video.fileName,
                    fileSize: video.fileSize,
                },
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * DELETE /videos/upload/:id/abort
     * Abort and cleanup an multipart upload
     */
    async abortUpload(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
        try {
            const sessionId = parseInt(req.params.id, 10);

            const session = await UploadSession.findOne({
                where: {
                    id: sessionId,
                    userId: req.user!.id,
                    status: UploadSessionStatus.ACTIVE,
                },
            });

            if (!session) {
                throw new AppError('Upload session not found', 404, 'SESSION_NOT_FOUND');
            }

            const video = await Video.findByPk(session.videoId);

            // Abort on OSS
            if (video) {
                await ossService.abortMultipartUpload(video.ossKey, session.uploadId);
                await video.update({ status: VideoStatus.FAILED });
            }

            await session.update({ status: UploadSessionStatus.ABORTED });

            logger.info('Upload aborted', {
                userId: req.user!.id,
                sessionId: session.id,
            });

            res.json({
                success: true,
                message: 'Upload aborted and cleaned up',
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * GET /videos/:id
     * Get video metadata and presigned playback URL
     */
    async getVideo(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
        try {
            const videoId = parseInt(req.params.id, 10);

            const video = await Video.findOne({
                where: { id: videoId, deletedAt: null },
                include: [
                    {
                        model: User,
                        as: 'user',
                        attributes: ['id', 'name', 'email'],
                    },
                ],
            });

            if (!video) {
                throw new AppError('Video not found', 404, 'VIDEO_NOT_FOUND');
            }

            // Check permissions (viewer can only see ready, uploader can see their own)
            if (req.user!.role === UserRole.VIEWER && video.status !== VideoStatus.READY) {
                throw new AppError('Video not available', 403, 'FORBIDDEN');
            }
            if (req.user!.role === UserRole.UPLOADER && video.userId !== req.user!.id && video.status !== VideoStatus.READY) {
                throw new AppError('Access denied', 403, 'FORBIDDEN');
            }

            // Generate presigned URL for playback
            let playbackUrl: string | null = null;
            if (video.status === VideoStatus.READY) {
                playbackUrl = await ossService.generatePresignedUrl(video.ossKey, 7200); // 2 hours
            }

            res.json({
                success: true,
                data: {
                    video,
                    playbackUrl,
                },
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * DELETE /videos/:id
     * Soft delete a video
     */
    async deleteVideo(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
        try {
            const videoId = parseInt(req.params.id, 10);

            const video = await Video.findOne({
                where: { id: videoId, deletedAt: null },
            });

            if (!video) {
                throw new AppError('Video not found', 404, 'VIDEO_NOT_FOUND');
            }

            // Check ownership (uploaders can only delete their own)
            if (req.user!.role !== UserRole.ADMIN && video.userId !== req.user!.id) {
                throw new AppError('You can only delete your own videos', 403, 'FORBIDDEN');
            }

            // Soft delete
            await video.update({
                status: VideoStatus.DELETED,
                deletedAt: new Date(),
            });

            logger.info('Video soft-deleted', {
                userId: req.user!.id,
                videoId: video.id,
            });

            res.json({
                success: true,
                message: 'Video deleted successfully',
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * GET /videos/storage/stats
     * Get storage usage for the current user
     */
    async getStorageStats(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
        try {
            const stats = await storageService.getUserStorageStats(req.user!.id);

            res.json({
                success: true,
                data: stats,
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * GET /videos/upload/:id/status
     * Get upload session status (for resume support)
     */
    async getUploadStatus(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
        try {
            const sessionId = parseInt(req.params.id, 10);

            const session = await UploadSession.findOne({
                where: {
                    id: sessionId,
                    userId: req.user!.id,
                },
            });

            if (!session) {
                throw new AppError('Upload session not found', 404, 'SESSION_NOT_FOUND');
            }

            res.json({
                success: true,
                data: {
                    sessionId: session.id,
                    status: session.status,
                    totalChunks: session.totalChunks,
                    uploadedChunks: session.uploadedChunks,
                    parts: session.parts,
                    progress: Math.round((session.uploadedChunks / session.totalChunks) * 100),
                },
            });
        } catch (error) {
            next(error);
        }
    }
}

export default new VideoController();
