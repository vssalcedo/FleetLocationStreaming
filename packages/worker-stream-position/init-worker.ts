import 'reflect-metadata';

import { container } from 'tsyringe';
import { Logger } from '@domusjs/core';
import { KafkaLocationStreamingWorker } from './infra/consumers/kafka-location-streaming.consumer';
import { registerWorkerDependencies } from './register-dependencies';

async function bootstrap() {

    await registerWorkerDependencies();
    
    const logger = await container.resolve<Logger>('Logger');

    try {
        logger.info('Starting streaming position worker...');

        const broadcastWorker = new KafkaLocationStreamingWorker(
            ["localhost:9092"],
            "location-broadcast-group",
            "driver-locations",
            4000
        );
        await broadcastWorker.start();

        process.on('SIGINT', async () => {
            logger.info('Worker shutting down...');
            await broadcastWorker.disconnect();
            process.exit(0);
        });

        process.on('SIGTERM', async () => {
            logger.info('Worker shutting down...');
            await broadcastWorker.disconnect();
            process.exit(0);
        });
    } catch (err) {
        logger.error('Worker failed to start', err);
        process.exit(1);
    }
}

bootstrap();
