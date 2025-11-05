import 'reflect-metadata';

import { container } from 'tsyringe';
import { Logger } from '@domusjs/core';
import { registerDomusCore, PinoLogger } from '@domusjs/infrastructure';

import { createServer } from './server';
import { registerDriverBoundedContext } from './contexts/driver-context/register-dependencies';

async function registerDependencies() {
    registerDomusCore({
        logger: new PinoLogger()
    });
    
    await registerDriverBoundedContext();
}

async function bootstrap() {
    await registerDependencies(); // Register all dependencies before starting the server

    const logger = container.resolve<Logger>('Logger');

    try {
        const app = createServer();
        const port = process.env.PORT || 3000;

        app.listen(port, () => {
            logger.info(`Server running on port ${port}`);
        });

        process.on('SIGINT', async () => {
            logger.info('Shutting down...');
            process.exit(0);
        });

    } catch (err) {
        logger.error('Error in bootstrap', err);
    }
}

bootstrap();
