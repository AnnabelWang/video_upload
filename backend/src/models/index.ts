import User from './User';
import Video from './Video';
import UploadSession from './UploadSession';
import RefreshToken from './RefreshToken';

// --- Associations ---

// User has many Videos
User.hasMany(Video, { foreignKey: 'userId', as: 'videos' });
Video.belongsTo(User, { foreignKey: 'userId', as: 'user' });

// Video has many UploadSessions
Video.hasMany(UploadSession, { foreignKey: 'videoId', as: 'uploadSessions' });
UploadSession.belongsTo(Video, { foreignKey: 'videoId', as: 'video' });

// User has many UploadSessions
User.hasMany(UploadSession, { foreignKey: 'userId', as: 'uploadSessions' });
UploadSession.belongsTo(User, { foreignKey: 'userId', as: 'user' });

// User has many RefreshTokens
User.hasMany(RefreshToken, { foreignKey: 'userId', as: 'refreshTokens' });
RefreshToken.belongsTo(User, { foreignKey: 'userId', as: 'user' });

export { User, Video, UploadSession, RefreshToken };
