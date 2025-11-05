
import { container } from 'tsyringe';
import { Kafka } from "kafkajs";
import { Redis } from 'ioredis';
import { 
    registerDomusCore, 
    registerCommandHandler,
    PinoLogger 
} from '@domusjs/infrastructure';
import { CommandBus } from '@domusjs/core';

import { RedisDriverLocationRepository } from './infra/repos/redis-driver-location.repository';
import { KafkaDriverLocationConsumer } from './infra/consumers/kafka-driver-location-consumer';
import { UpdateDriverLocationCommand } from './application/commands/update-driver-location.command';
import { UpdateDriverLocationCommandHandler } from './application/handlers/update-driver-location.command-handler';


export async function registerWorkerDependencies() {

  registerDomusCore({
    logger: new PinoLogger()
  });

  container.registerInstance<Redis>('Redis', new Redis(
    process.env.REDIS_URL || 'redis://localhost:6379'
  ));

  container.register('DriverLocationRepository', {
    useClass: RedisDriverLocationRepository,
  });

  container.registerInstance<Kafka>('Kafka', new Kafka({
    clientId: 'worker-location-updater',
    brokers: ['localhost:9092'],
  }));

  container.register('KafkaDriverLocationConsumer', {
    useClass: KafkaDriverLocationConsumer,
  });

  const commandBus = container.resolve<CommandBus>('CommandBus');

  registerCommandHandler(
    commandBus,
    UpdateDriverLocationCommand,
    UpdateDriverLocationCommandHandler
  )
}
