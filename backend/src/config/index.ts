import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const config = {
    env: process.env.NODE_ENV || 'development',
    port: parseInt(process.env.PORT || '4000', 10),
    frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',

    db: {
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT || '5432', 10),
        name: process.env.DB_NAME || 'video_upload',
        user: process.env.DB_USER || 'postgres',
        password: process.env.DB_PASSWORD || 'postgres123',
    },

    jwt: {
        secret: process.env.JWT_SECRET || 'dev-jwt-secret-change-me',
        expiresIn: process.env.JWT_EXPIRES_IN || '15m',
        refreshSecret: process.env.JWT_REFRESH_SECRET || 'dev-refresh-secret-change-me',
        refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
    },

    oss: {
        region: process.env.OSS_REGION || 'oss-cn-hangzhou',
        accessKeyId: process.env.OSS_ACCESS_KEY_ID || '',
        accessKeySecret: process.env.OSS_ACCESS_KEY_SECRET || '',
        bucket: process.env.OSS_BUCKET || '',
        bucketHK: process.env.OSS_BUCKET_HK || '',
        endpoint: process.env.OSS_ENDPOINT || 'https://oss-cn-hangzhou.aliyuncs.com',
        endpointHK: process.env.OSS_ENDPOINT_HK || 'https://oss-cn-hongkong.aliyuncs.com',
    },

    upload: {
        chunkSize: parseInt(process.env.UPLOAD_CHUNK_SIZE || '5242880', 10), // 5MB default
        maxFileSize: parseInt(process.env.UPLOAD_MAX_FILE_SIZE || '1099511627776', 10), // 1TB
        maxConcurrentChunks: parseInt(process.env.UPLOAD_MAX_CONCURRENT_CHUNKS || '5', 10),
        maxRetries: parseInt(process.env.UPLOAD_MAX_RETRIES || '3', 10),
    },

    smtp: {
        host: process.env.SMTP_HOST || '',
        port: parseInt(process.env.SMTP_PORT || '587', 10),
        user: process.env.SMTP_USER || '',
        pass: process.env.SMTP_PASS || '',
        from: process.env.SMTP_FROM || 'noreply@videoupload.com',
    },

    rateLimit: {
        auth: {
            max: parseInt(process.env.RATE_LIMIT_AUTH_MAX || '5', 10),
            windowMs: parseInt(process.env.RATE_LIMIT_AUTH_WINDOW_MS || '60000', 10),
        },
        upload: {
            max: parseInt(process.env.RATE_LIMIT_UPLOAD_MAX || '20', 10),
            windowMs: parseInt(process.env.RATE_LIMIT_UPLOAD_WINDOW_MS || '60000', 10),
        },
    },

    redis: {
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379', 10),
        password: process.env.REDIS_PASSWORD || '',
    },
};

export default config;
