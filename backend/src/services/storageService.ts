import { Op, fn, col, literal } from 'sequelize';
import { Video } from '../models';
import { VideoStatus, StorageStats } from '../types';
import logger from '../utils/logger';

class StorageService {
    /**
     * Get storage usage stats for a specific user
     */
    async getUserStorageStats(userId: number): Promise<StorageStats> {
        try {
            // Total files and total size
            const result = await Video.findOne({
                where: {
                    userId,
                    status: { [Op.ne]: VideoStatus.DELETED },
                    deletedAt: null,
                },
                attributes: [
                    [fn('COUNT', col('id')), 'totalFiles'],
                    [fn('COALESCE', fn('SUM', col('file_size')), 0), 'totalSize'],
                ],
                raw: true,
            }) as any;

            // Usage broken down by mime type
            const byFormat = await Video.findAll({
                where: {
                    userId,
                    status: { [Op.ne]: VideoStatus.DELETED },
                    deletedAt: null,
                },
                attributes: [
                    'mimeType',
                    [fn('COUNT', col('id')), 'count'],
                    [fn('COALESCE', fn('SUM', col('file_size')), 0), 'size'],
                ],
                group: ['mimeType'],
                raw: true,
            }) as any[];

            const usedByFormat: Record<string, { count: number; size: number }> = {};
            byFormat.forEach((item) => {
                usedByFormat[item.mimeType] = {
                    count: parseInt(item.count, 10),
                    size: parseInt(item.size, 10),
                };
            });

            return {
                totalFiles: parseInt(result?.totalFiles || '0', 10),
                totalSize: parseInt(result?.totalSize || '0', 10),
                usedByFormat,
            };
        } catch (error: any) {
            logger.error('Failed to get user storage stats', { userId, error: error.message });
            throw error;
        }
    }

    /**
     * Get global storage stats (admin)
     */
    async getGlobalStorageStats(): Promise<StorageStats & { userCount: number }> {
        try {
            const result = await Video.findOne({
                where: {
                    status: { [Op.ne]: VideoStatus.DELETED },
                    deletedAt: null,
                },
                attributes: [
                    [fn('COUNT', col('id')), 'totalFiles'],
                    [fn('COALESCE', fn('SUM', col('file_size')), 0), 'totalSize'],
                    [fn('COUNT', fn('DISTINCT', col('user_id'))), 'userCount'],
                ],
                raw: true,
            }) as any;

            const byFormat = await Video.findAll({
                where: {
                    status: { [Op.ne]: VideoStatus.DELETED },
                    deletedAt: null,
                },
                attributes: [
                    'mimeType',
                    [fn('COUNT', col('id')), 'count'],
                    [fn('COALESCE', fn('SUM', col('file_size')), 0), 'size'],
                ],
                group: ['mimeType'],
                raw: true,
            }) as any[];

            const usedByFormat: Record<string, { count: number; size: number }> = {};
            byFormat.forEach((item) => {
                usedByFormat[item.mimeType] = {
                    count: parseInt(item.count, 10),
                    size: parseInt(item.size, 10),
                };
            });

            return {
                totalFiles: parseInt(result?.totalFiles || '0', 10),
                totalSize: parseInt(result?.totalSize || '0', 10),
                userCount: parseInt(result?.userCount || '0', 10),
                usedByFormat,
            };
        } catch (error: any) {
            logger.error('Failed to get global storage stats', { error: error.message });
            throw error;
        }
    }
}

export default new StorageService();
