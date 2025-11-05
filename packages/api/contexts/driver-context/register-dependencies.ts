import { CommandBus, QueryBus } from '@domusjs/core';
import { container } from 'tsyringe';
import { registerCommandHandler, registerQueryHandler } from '@domusjs/infrastructure';
import { Redis } from 'ioredis';

import { RedisDriverLocationRepository } from './infra/repos/redis-driver-location.repository';
import { UpdateDriverLocationCommandHandler } from './application/handlers/update-driver-location.command-handler';
import { GetDriverLocationQueryHandler } from './application/handlers/get-driver-location.query-handler';
import { UpdateDriverLocationCommand } from './application/commands/update-driver-location.command';
import { GetDriverLocationQuery } from './application/queries/get-driver-location.query';
import { KafkaDriverLocationProducer } from './infra/producers/kafka-driver-location-producer';
import { DriverLocationProducer } from './application/interfaces/update-driver-location.producer';


async function registerProducers() {

  container.registerSingleton<DriverLocationProducer>(
    'DriverLocationProducer',
    KafkaDriverLocationProducer
  );

  const updateDriverLocationProducer = container.resolve<DriverLocationProducer>('DriverLocationProducer');
  await updateDriverLocationProducer.connect();

  const shutdown = async () => {
    console.log('Shutting down gracefully...');
    await updateDriverLocationProducer.disconnect();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

export async function registerDriverBoundedContext() {

  const commandBus = container.resolve<CommandBus>('CommandBus');
  const queryBus = container.resolve<QueryBus>('QueryBus');

  container.registerInstance<Redis>('Redis', new Redis(
    process.env.REDIS_URL || 'redis://localhost:6379'
  ));

  // Repositories
  container.register('DriverLocationRepository', {
    useClass: RedisDriverLocationRepository,
  });

  // Producers
  await registerProducers();

  // Commands
  registerCommandHandler(
    commandBus,
    UpdateDriverLocationCommand,
    UpdateDriverLocationCommandHandler
  );


  // Queries
  registerQueryHandler(
    queryBus,
    GetDriverLocationQuery,
    GetDriverLocationQueryHandler
  );
}
