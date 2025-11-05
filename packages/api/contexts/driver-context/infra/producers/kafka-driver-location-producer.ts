import { KafkaProducer } from './kafka.producer';
import { DriverLocationProducer } from '../../application/interfaces/update-driver-location.producer';

export class KafkaDriverLocationProducer extends KafkaProducer implements DriverLocationProducer {

  constructor() {
    super('driver-location-producer', ['localhost:9092']);
  }

  async publish(driverId: string, lat: number, lng: number) {
    await this.producer.send({
      topic: 'driver-locations',
      messages: [
        {
          key: driverId,
          value: JSON.stringify({
            driverId,
            coords: { lat, lng },
            timestamp: Date.now(),
          }),
        },
      ],
    });
  }
}
