import app from './app';
import config from './config';
import sequelize from './config/database';
import logger from './utils/logger';

// Import models to ensure associations are set up
import './models';

async function startServer(): Promise<void> {
    try {
        // Test database connection
        await sequelize.authenticate();
        logger.info('Database connection established');

        // Sync models (creates tables if they don't exist)
        await sequelize.sync({ alter: config.env === 'development' });
        logger.info('Database models synchronized');

        // Start server
        app.listen(config.port, () => {
            logger.info(`Server started`, {
                port: config.port,
                env: config.env,
                frontendUrl: config.frontendUrl,
            });
            console.log(`
╔══════════════════════════════════════════════╗
║     Video Upload Platform API Server         ║
║──────────────────────────────────────────────║
║  Port:  ${config.port}                              ║
║  Env:   ${config.env.padEnd(36)}║
║  API:   http://localhost:${config.port}/api            ║
║  Health: http://localhost:${config.port}/health         ║
╚══════════════════════════════════════════════╝
      `);
        });
    } catch (error: any) {
        logger.error('Failed to start server', { error: error.message, stack: error.stack });
        process.exit(1);
    }
}

// Graceful shutdown
process.on('SIGTERM', async () => {
    logger.info('SIGTERM received. Closing server...');
    await sequelize.close();
    process.exit(0);
});

process.on('SIGINT', async () => {
    logger.info('SIGINT received. Closing server...');
    await sequelize.close();
    process.exit(0);
});

startServer();
