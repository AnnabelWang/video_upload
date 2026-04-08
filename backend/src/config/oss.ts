import OSS from 'ali-oss';
import config from './index';

/**
 * Create an OSS client for the primary (Hangzhou) bucket
 */
export function createOSSClient(): OSS {
    return new OSS({
        region: config.oss.region,
        accessKeyId: config.oss.accessKeyId,
        accessKeySecret: config.oss.accessKeySecret,
        bucket: config.oss.bucket,
        endpoint: config.oss.endpoint,
        timeout: '120s',
    });
}

/**
 * Create an OSS client for the Hong Kong bucket
 */
export function createOSSClientHK(): OSS {
    return new OSS({
        region: 'oss-cn-hongkong',
        accessKeyId: config.oss.accessKeyId,
        accessKeySecret: config.oss.accessKeySecret,
        bucket: config.oss.bucketHK,
        endpoint: config.oss.endpointHK,
        timeout: '120s',
    });
}

export default createOSSClient;
