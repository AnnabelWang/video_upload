import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config/database';

interface RefreshTokenAttributes {
    id: number;
    userId: number;
    token: string;
    expiresAt: Date;
    revoked: boolean;
    createdAt?: Date;
    updatedAt?: Date;
}

interface RefreshTokenCreationAttributes extends Optional<RefreshTokenAttributes, 'id' | 'revoked'> { }

class RefreshToken
    extends Model<RefreshTokenAttributes, RefreshTokenCreationAttributes>
    implements RefreshTokenAttributes {
    declare id: number;
    declare userId: number;
    declare token: string;
    declare expiresAt: Date;
    declare revoked: boolean;
    declare readonly createdAt: Date;
    declare readonly updatedAt: Date;
}

RefreshToken.init(
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        userId: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: 'users',
                key: 'id',
            },
        },
        token: {
            type: DataTypes.STRING(500),
            allowNull: false,
            unique: true,
        },
        expiresAt: {
            type: DataTypes.DATE,
            allowNull: false,
        },
        revoked: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: false,
        },
    },
    {
        sequelize,
        tableName: 'refresh_tokens',
        indexes: [
            { fields: ['user_id'] },
            { fields: ['token'] },
            { fields: ['expires_at'] },
        ],
    }
);

export default RefreshToken;
