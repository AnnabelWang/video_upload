// Upload configuration constants
export const CHUNK_SIZE = 5 * 1024 * 1024; // 5MB default chunk size
export const MAX_CONCURRENT_CHUNKS = 3;
export const MAX_RETRIES = 3;
export const RETRY_BASE_DELAY = 1000; // 1 second

export const SUPPORTED_VIDEO_TYPES = [
    'video/mp4',
    'video/quicktime',
    'video/x-msvideo',
    'video/x-matroska',
];

export const SUPPORTED_EXTENSIONS = ['.mp4', '.mov', '.avi', '.mkv'];

export const MAX_FILE_SIZE = 1024 * 1024 * 1024 * 1024; // 1TB

export const ROLES = {
    ADMIN: 'admin',
    UPLOADER: 'uploader',
    VIEWER: 'viewer',
} as const;

export const VIDEO_STATUS = {
    UPLOADING: 'uploading',
    READY: 'ready',
    DELETED: 'deleted',
    FAILED: 'failed',
} as const;

export const VIDEO_STATUS_LABELS: Record<string, string> = {
    uploading: 'Uploading',
    ready: 'Ready',
    deleted: 'Deleted',
    failed: 'Failed',
};

export const VIDEO_STATUS_COLORS: Record<string, string> = {
    uploading: 'badge-warning',
    ready: 'badge-success',
    deleted: 'badge-danger',
    failed: 'badge-danger',
};

export function formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(2)} ${units[i]}`;
}

export function formatDuration(seconds: number): string {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    return `${m}:${s.toString().padStart(2, '0')}`;
}

export function formatDate(date: string | Date): string {
    return new Date(date).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}
