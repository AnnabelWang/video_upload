import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config/database';
import { VideoStatus } from '../types';

interface VideoAttributes {
    id: number;
    title: string;
    userId: number;
    fileName: string;
    fileSize: number;
    mimeType: string;
    status: VideoStatus;
    ossKey: string;
    ossBucket: string;
    duration: number | null;
    thumbnailUrl: string | null;
    deletedAt: Date | null;
    createdAt?: Date;
    updatedAt?: Date;
}

interface VideoCreationAttributes extends Optional<VideoAttributes, 'id' | 'status' | 'duration' | 'thumbnailUrl' | 'deletedAt'> { }

class Video extends Model<VideoAttributes, VideoCreationAttributes> implements VideoAttributes {
    declare id: number;
    declare title: string;
    declare userId: number;
    declare fileName: string;
    declare fileSize: number;
    declare mimeType: string;
    declare status: VideoStatus;
    declare ossKey: string;
    declare ossBucket: string;
    declare duration: number | null;
    declare thumbnailUrl: string | null;
    declare deletedAt: Date | null;
    declare readonly createdAt: Date;
    declare readonly updatedAt: Date;
}

Video.init(
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        title: {
            type: DataTypes.STRING(500),
            allowNull: false,
        },
        userId: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: 'users',
                key: 'id',
            },
        },
        fileName: {
            type: DataTypes.STRING(500),
            allowNull: false,
        },
        fileSize: {
            type: DataTypes.BIGINT,
            allowNull: false,
        },
        mimeType: {
            type: DataTypes.STRING(100),
            allowNull: false,
        },
        status: {
            type: DataTypes.ENUM(...Object.values(VideoStatus)),
            allowNull: false,
            defaultValue: VideoStatus.UPLOADING,
        },
        ossKey: {
            type: DataTypes.STRING(1000),
            allowNull: false,
        },
        ossBucket: {
            type: DataTypes.STRING(200),
            allowNull: false,
        },
        duration: {
            type: DataTypes.FLOAT,
            allowNull: true,
        },
        thumbnailUrl: {
            type: DataTypes.STRING(1000),
            allowNull: true,
        },
        deletedAt: {
            type: DataTypes.DATE,
            allowNull: true,
        },
    },
    {
        sequelize,
        tableName: 'videos',
        indexes: [
            { fields: ['user_id'] },
            { fields: ['status'] },
            { fields: ['deleted_at'] },
        ],
    }
);

export default Video;
