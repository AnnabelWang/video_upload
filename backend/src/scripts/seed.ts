import sequelize from '../config/database';
import { User } from '../models';
import { UserRole } from '../types';
import logger from '../utils/logger';

async function seed(): Promise<void> {
    try {
        await sequelize.authenticate();
        await sequelize.sync({ alter: true });

        // Create default admin user
        const [admin, created] = await User.findOrCreate({
            where: { email: 'admin@videoupload.com' },
            defaults: {
                email: 'admin@videoupload.com',
                password: 'Admin@123456',
                name: 'System Admin',
                role: UserRole.ADMIN,
            },
        });

        if (created) {
            logger.info('Default admin user created', { email: admin.email });
        } else {
            logger.info('Default admin user already exists', { email: admin.email });
        }

        // Create sample users
        const sampleUsers = [
            { email: 'uploader@test.com', password: 'Test@123456', name: 'Test Uploader', role: UserRole.UPLOADER },
            { email: 'viewer@test.com', password: 'Test@123456', name: 'Test Viewer', role: UserRole.VIEWER },
        ];

        for (const userData of sampleUsers) {
            const [user, wasCreated] = await User.findOrCreate({
                where: { email: userData.email },
                defaults: userData,
            });
            if (wasCreated) {
                logger.info('Sample user created', { email: user.email, role: user.role });
            }
        }

        console.log('\n✅ Database seeded successfully!\n');
        console.log('Default credentials:');
        console.log('  Admin:    admin@videoupload.com / Admin@123456');
        console.log('  Uploader: uploader@test.com / Test@123456');
        console.log('  Viewer:   viewer@test.com / Test@123456');
        console.log('');

        process.exit(0);
    } catch (error: any) {
        logger.error('Seed failed', { error: error.message });
        process.exit(1);
    }
}

seed();
