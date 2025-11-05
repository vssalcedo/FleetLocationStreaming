import 'reflect-metadata';

import { container } from 'tsyringe';
import { Logger } from '@domusjs/core';
import { registerWorkerDependencies } from './register-dependencies';
import { KafkaDriverLocationConsumer } from './infra/consumers/kafka-driver-location-consumer';

async function bootstrap() {
  await registerWorkerDependencies();

  const logger = container.resolve<Logger>('Logger');
  const consumer = container.resolve(KafkaDriverLocationConsumer);

  try {
    logger.info('Starting Worker Location Updater...');
    await consumer.connect();
    await consumer.subscribe('driver-locations');

    process.on('SIGINT', async () => {
      logger.info('Worker shutting down...');
      await consumer.disconnect();
      process.exit(0);
    });

    process.on('SIGTERM', async () => {
      logger.info('Worker shutting down...');
      await consumer.disconnect();
      process.exit(0);
    });
  } catch (err) {
    logger.error('Worker failed to start', err);
    process.exit(1);
  }
}

bootstrap();
