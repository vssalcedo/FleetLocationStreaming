
import Redis from 'ioredis';
import { injectable, inject } from "tsyringe";

import { Coordinates } from '../../../../../shared/vo/coordinates.vo';
import { DriverLocationRepository } from '../../application/repos/driver-location.repository';

@injectable()
export class RedisDriverLocationRepository implements DriverLocationRepository {

  constructor(@inject('Redis') private readonly redis: Redis) { }

  async get(driverId: string): Promise<(Coordinates & { updatedAt: number }) | null> {
    const key = `driver:${driverId}:location`;
    const result = await this.redis.hgetall(key);

    if (!result || !result.lat || !result.lng || !result.updatedAt) return null;

    const coordinates = Coordinates.create({
      latitude: parseFloat(result.lat),
      longitude: parseFloat(result.lng),
    });

    return Object.assign(coordinates, {
      updatedAt: parseInt(result.updatedAt),
    });
  }
}
