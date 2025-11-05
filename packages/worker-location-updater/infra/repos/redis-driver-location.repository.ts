
import { DriverLocationRepository } from '../../application/interfaces/driver-location.repository';
import Redis from 'ioredis';
import { Coordinates } from '../../../shared/vo/coordinates.vo';
import { inject, injectable } from 'tsyringe';

@injectable()
export class RedisDriverLocationRepository implements DriverLocationRepository {

  constructor(@inject('Redis') private readonly redis: Redis) { }

  async update(driverId: string, location: Coordinates): Promise<void> {
    const key = `driver:${driverId}:location`;

    await this.redis.hset(key, {
      lat: location.props.latitude.toString(),
      lng: location.props.longitude.toString(),
      updatedAt: Date.now().toString(),
    });
  }
}
