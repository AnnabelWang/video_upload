import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config/database';
import { UploadSessionStatus } from '../types';

interface UploadSessionAttributes {
    id: number;
    videoId: number;
    userId: number;
    uploadId: string;       // OSS multipart upload ID
    totalChunks: number;
    uploadedChunks: number;
    totalSize: number;
    chunkSize: number;
    status: UploadSessionStatus;
    parts: object[];        // Array of { partNumber, etag }
    createdAt?: Date;
    updatedAt?: Date;
}

interface UploadSessionCreationAttributes
    extends Optional<UploadSessionAttributes, 'id' | 'uploadedChunks' | 'parts' | 'status'> { }

class UploadSession
    extends Model<UploadSessionAttributes, UploadSessionCreationAttributes>
    implements UploadSessionAttributes {
    declare id: number;
    declare videoId: number;
    declare userId: number;
    declare uploadId: string;
    declare totalChunks: number;
    declare uploadedChunks: number;
    declare totalSize: number;
    declare chunkSize: number;
    declare status: UploadSessionStatus;
    declare parts: { partNumber: number; etag: string }[];
    declare readonly createdAt: Date;
    declare readonly updatedAt: Date;
}

UploadSession.init(
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        videoId: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: 'videos',
                key: 'id',
            },
        },
        userId: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: 'users',
                key: 'id',
            },
        },
        uploadId: {
            type: DataTypes.STRING(500),
            allowNull: false,
            comment: 'OSS multipart upload ID',
        },
        totalChunks: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        uploadedChunks: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0,
        },
        totalSize: {
            type: DataTypes.BIGINT,
            allowNull: false,
        },
        chunkSize: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        status: {
            type: DataTypes.ENUM(...Object.values(UploadSessionStatus)),
            allowNull: false,
            defaultValue: UploadSessionStatus.ACTIVE,
        },
        parts: {
            type: DataTypes.JSONB,
            allowNull: false,
            defaultValue: [],
            comment: 'Array of { partNumber, etag } for completed parts',
        },
    },
    {
        sequelize,
        tableName: 'upload_sessions',
        indexes: [
            { fields: ['video_id'] },
            { fields: ['user_id'] },
            { fields: ['status'] },
            { fields: ['upload_id'] },
        ],
    }
);

export default UploadSession;
