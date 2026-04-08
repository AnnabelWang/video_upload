// ============================================
// Type Definitions
// ============================================

import { Request } from 'express';

export enum UserRole {
    UPLOADER = 'uploader',
    VIEWER = 'viewer',
    ADMIN = 'admin',
}

export enum VideoStatus {
    UPLOADING = 'uploading',
    READY = 'ready',
    DELETED = 'deleted',
    FAILED = 'failed',
}

export enum UploadSessionStatus {
    ACTIVE = 'active',
    COMPLETED = 'completed',
    ABORTED = 'aborted',
}

export interface JwtPayload {
    id: number;
    email: string;
    role: UserRole;
}

export interface AuthenticatedRequest extends Request {
    user?: JwtPayload;
}

export interface UploadInitRequest {
    fileName: string;
    fileSize: number;
    mimeType: string;
    title?: string;
}

export interface ChunkUploadResult {
    chunkIndex: number;
    etag: string;
    progress: number;
}

export interface PaginationQuery {
    page?: number;
    limit?: number;
    search?: string;
}

export interface VideoFilters extends PaginationQuery {
    status?: VideoStatus;
    userId?: number;
}

export interface StorageStats {
    totalFiles: number;
    totalSize: number;
    usedByFormat: Record<string, { count: number; size: number }>;
}

export interface PresignedUrlResult {
    url: string;
    expiresIn: number;
}

export const SUPPORTED_VIDEO_TYPES = [
    'video/mp4',
    'video/quicktime',    // .mov
    'video/x-msvideo',    // .avi
    'video/x-matroska',   // .mkv
];

export const SUPPORTED_EXTENSIONS = ['.mp4', '.mov', '.avi', '.mkv'];

export const VIDEO_NAMING_PATTERN = /^[a-zA-Z0-9_\-\u4e00-\u9fa5\s.]+$/;
