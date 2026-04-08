import OSS from 'ali-oss';
import { createOSSClient } from '../config/oss';
import config from '../config';
import logger from '../utils/logger';

class OSSService {
    private client: OSS;

    constructor() {
        this.client = createOSSClient();
    }

    /**
     * Initialize a multipart upload on OSS
     */
    async initMultipartUpload(ossKey: string): Promise<{ uploadId: string }> {
        try {
            const result = await this.client.initMultipartUpload(ossKey);
            logger.info('Multipart upload initiated', { ossKey, uploadId: result.uploadId });
            return { uploadId: result.uploadId };
        } catch (error: any) {
            logger.error('Failed to init multipart upload', { ossKey, error: error.message });
            throw error;
        }
    }

    /**
     * Upload a single part/chunk
     */
    async uploadPart(
        ossKey: string,
        uploadId: string,
        partNumber: number,
        data: Buffer | NodeJS.ReadableStream
    ): Promise<{ etag: string }> {
        try {
            const result = await this.client.uploadPart(ossKey, uploadId, partNumber, data);
            logger.debug('Part uploaded', { ossKey, partNumber, etag: result.etag });
            return { etag: result.etag };
        } catch (error: any) {
            logger.error('Failed to upload part', {
                ossKey,
                partNumber,
                uploadId,
                error: error.message,
            });
            throw error;
        }
    }

    /**
     * Complete the multipart upload
     */
    async completeMultipartUpload(
        ossKey: string,
        uploadId: string,
        parts: { number: number; etag: string }[]
    ): Promise<void> {
        try {
            await this.client.completeMultipartUpload(ossKey, uploadId, parts);
            logger.info('Multipart upload completed', { ossKey, uploadId, partsCount: parts.length });
        } catch (error: any) {
            logger.error('Failed to complete multipart upload', {
                ossKey,
                uploadId,
                error: error.message,
            });
            throw error;
        }
    }

    /**
     * Abort a multipart upload and clean up OSS temporary data
     */
    async abortMultipartUpload(ossKey: string, uploadId: string): Promise<void> {
        try {
            await this.client.abortMultipartUpload(ossKey, uploadId);
            logger.info('Multipart upload aborted', { ossKey, uploadId });
        } catch (error: any) {
            // Ignore 404 errors (upload may already be cleaned up)
            if (error.status !== 404) {
                logger.error('Failed to abort multipart upload', {
                    ossKey,
                    uploadId,
                    error: error.message,
                });
                throw error;
            }
        }
    }

    /**
     * List parts that have been uploaded for a multipart upload (for resume)
     */
    async listParts(ossKey: string, uploadId: string): Promise<{ partNumber: number; etag: string; size: number }[]> {
        try {
            const result = await this.client.listParts(ossKey, uploadId);
            return (result.parts || []).map((part: any) => ({
                partNumber: part.PartNumber,
                etag: part.ETag,
                size: part.Size,
            }));
        } catch (error: any) {
            logger.error('Failed to list parts', { ossKey, uploadId, error: error.message });
            throw error;
        }
    }

    /**
     * Generate a presigned URL for video playback
     */
    async generatePresignedUrl(ossKey: string, expiresIn: number = 3600): Promise<string> {
        try {
            const url = this.client.signatureUrl(ossKey, {
                expires: expiresIn,
                response: {
                    'content-disposition': 'inline',
                },
            });
            return url;
        } catch (error: any) {
            logger.error('Failed to generate presigned URL', { ossKey, error: error.message });
            throw error;
        }
    }

    /**
     * Delete an object from OSS
     */
    async deleteObject(ossKey: string): Promise<void> {
        try {
            await this.client.delete(ossKey);
            logger.info('Object deleted from OSS', { ossKey });
        } catch (error: any) {
            if (error.status !== 404) {
                logger.error('Failed to delete OSS object', { ossKey, error: error.message });
                throw error;
            }
        }
    }

    /**
     * Check if an object exists on OSS
     */
    async objectExists(ossKey: string): Promise<boolean> {
        try {
            await this.client.head(ossKey);
            return true;
        } catch {
            return false;
        }
    }

    /**
     * Get object metadata (size, content-type, etc.)
     */
    async getObjectMeta(ossKey: string): Promise<{ size: number; contentType: string }> {
        const result = await this.client.head(ossKey);
        return {
            size: parseInt(result.res.headers['content-length'] as string, 10),
            contentType: result.res.headers['content-type'] as string,
        };
    }
}

export default new OSSService();
