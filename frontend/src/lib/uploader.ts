import { videoAPI } from '@/lib/api';
import { CHUNK_SIZE, MAX_CONCURRENT_CHUNKS, MAX_RETRIES, RETRY_BASE_DELAY } from '@/lib/constants';

export interface UploadFile {
    file: File;
    id: string;
    title: string;
    progress: number;
    status: 'pending' | 'uploading' | 'completed' | 'failed' | 'cancelled';
    error?: string;
    sessionId?: number;
    videoId?: number;
    uploadedChunks: number;
    totalChunks: number;
    speed: number; // bytes per second
}

type ProgressCallback = (file: UploadFile) => void;
type CompletionCallback = (file: UploadFile) => void;

export class ChunkedUploader {
    private chunkSize: number;
    private maxConcurrent: number;
    private maxRetries: number;
    private onProgress: ProgressCallback;
    private onComplete: CompletionCallback;
    private onError: (file: UploadFile, error: string) => void;
    private abortControllers: Map<string, AbortController[]> = new Map();
    private activeUploads: Map<string, UploadFile> = new Map();

    constructor(options: {
        chunkSize?: number;
        maxConcurrent?: number;
        maxRetries?: number;
        onProgress: ProgressCallback;
        onComplete: CompletionCallback;
        onError: (file: UploadFile, error: string) => void;
    }) {
        this.chunkSize = options.chunkSize || CHUNK_SIZE;
        this.maxConcurrent = options.maxConcurrent || MAX_CONCURRENT_CHUNKS;
        this.maxRetries = options.maxRetries || MAX_RETRIES;
        this.onProgress = options.onProgress;
        this.onComplete = options.onComplete;
        this.onError = options.onError;
    }

    /**
     * Start uploading a file
     */
    async upload(uploadFile: UploadFile): Promise<void> {
        const { file, id, title } = uploadFile;

        try {
            // Initialize upload session on the server
            const initResponse = await videoAPI.initUpload({
                fileName: file.name,
                fileSize: file.size,
                mimeType: file.type,
                title: title || file.name,
            });

            const { sessionId, totalChunks, videoId } = initResponse.data.data;

            uploadFile.sessionId = sessionId;
            uploadFile.videoId = videoId;
            uploadFile.totalChunks = totalChunks;
            uploadFile.status = 'uploading';

            this.activeUploads.set(id, uploadFile);
            this.abortControllers.set(id, []);

            // Check for already uploaded chunks (resume support)
            let completedChunks: Set<number> = new Set();
            try {
                const statusResponse = await videoAPI.getUploadStatus(sessionId);
                const parts = statusResponse.data.data.parts || [];
                parts.forEach((p: any) => completedChunks.add(p.partNumber - 1));
                uploadFile.uploadedChunks = completedChunks.size;
            } catch {
                // Ignore — start fresh
            }

            // Upload chunks with concurrency control
            const chunks = this.createChunkQueue(file, totalChunks, completedChunks);
            await this.uploadChunksWithConcurrency(uploadFile, chunks);

            // Check if cancelled during upload
            if (uploadFile.status === 'cancelled') return;

            // Complete the upload
            await videoAPI.completeUpload(sessionId);

            uploadFile.status = 'completed';
            uploadFile.progress = 100;
            this.onComplete(uploadFile);
        } catch (error: any) {
            if (uploadFile.status !== 'cancelled') {
                uploadFile.status = 'failed';
                uploadFile.error = error.response?.data?.message || error.message;
                this.onError(uploadFile, uploadFile.error!);
            }
        } finally {
            this.activeUploads.delete(id);
            this.abortControllers.delete(id);
        }
    }

    /**
     * Cancel an active upload
     */
    async cancel(fileId: string): Promise<void> {
        const uploadFile = this.activeUploads.get(fileId);
        if (!uploadFile) return;

        uploadFile.status = 'cancelled';

        // Abort all in-flight requests
        const controllers = this.abortControllers.get(fileId) || [];
        controllers.forEach((c) => c.abort());

        // Abort the OSS multipart upload
        if (uploadFile.sessionId) {
            try {
                await videoAPI.abortUpload(uploadFile.sessionId);
            } catch {
                // Ignore cleanup errors
            }
        }

        this.activeUploads.delete(fileId);
        this.abortControllers.delete(fileId);
    }

    /**
     * Create a queue of chunks to upload (skipping already completed ones)
     */
    private createChunkQueue(
        file: File,
        totalChunks: number,
        completedChunks: Set<number>
    ): { index: number; blob: Blob }[] {
        const chunks: { index: number; blob: Blob }[] = [];

        for (let i = 0; i < totalChunks; i++) {
            if (completedChunks.has(i)) continue;

            const start = i * this.chunkSize;
            const end = Math.min(start + this.chunkSize, file.size);
            chunks.push({
                index: i,
                blob: file.slice(start, end),
            });
        }

        return chunks;
    }

    /**
     * Upload chunks with controlled concurrency
     */
    private async uploadChunksWithConcurrency(
        uploadFile: UploadFile,
        chunks: { index: number; blob: Blob }[]
    ): Promise<void> {
        let chunkIndex = 0;
        const startTime = Date.now();
        let totalBytesUploaded = uploadFile.uploadedChunks * this.chunkSize;

        const uploadNext = async (): Promise<void> => {
            while (chunkIndex < chunks.length) {
                if (uploadFile.status === 'cancelled') return;

                const chunk = chunks[chunkIndex++];
                await this.uploadSingleChunk(uploadFile, chunk.index, chunk.blob);

                uploadFile.uploadedChunks++;
                totalBytesUploaded += chunk.blob.size;

                const elapsed = (Date.now() - startTime) / 1000;
                uploadFile.speed = elapsed > 0 ? totalBytesUploaded / elapsed : 0;
                uploadFile.progress = Math.round(
                    (uploadFile.uploadedChunks / uploadFile.totalChunks) * 100
                );

                this.onProgress(uploadFile);
            }
        };

        // Run concurrent workers
        const workers = Array.from(
            { length: Math.min(this.maxConcurrent, chunks.length) },
            () => uploadNext()
        );

        await Promise.all(workers);
    }

    /**
     * Upload a single chunk with retry logic
     */
    private async uploadSingleChunk(
        uploadFile: UploadFile,
        chunkIndex: number,
        blob: Blob
    ): Promise<void> {
        let retries = 0;

        while (retries <= this.maxRetries) {
            if (uploadFile.status === 'cancelled') return;

            try {
                const controller = new AbortController();
                const controllers = this.abortControllers.get(uploadFile.id) || [];
                controllers.push(controller);
                this.abortControllers.set(uploadFile.id, controllers);

                await videoAPI.uploadChunk(uploadFile.sessionId!, chunkIndex, blob);
                return;
            } catch (error: any) {
                if (uploadFile.status === 'cancelled') return;
                if (error.name === 'AbortError') return;

                retries++;
                if (retries > this.maxRetries) {
                    throw new Error(`Chunk ${chunkIndex} failed after ${this.maxRetries} retries`);
                }

                // Exponential backoff with jitter
                const delay = Math.min(
                    RETRY_BASE_DELAY * Math.pow(2, retries) + Math.random() * 1000,
                    30000
                );
                await new Promise((resolve) => setTimeout(resolve, delay));
            }
        }
    }
}
