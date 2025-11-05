import { Kafka, Producer } from 'kafkajs';

export abstract class KafkaProducer {
  protected producer: Producer;

  constructor(clientId: string, brokers: string[] = ['localhost:9092']) {
    const kafka = new Kafka({
      clientId,
      brokers,
    });
    this.producer = kafka.producer();
  }

  async connect(): Promise<void> {
    await this.producer.connect();
    console.log(`[Kafka] Producer ${this.constructor.name} connected`);
  }

  async disconnect(): Promise<void> {
    await this.producer.disconnect();
    console.log(`[Kafka] Producer ${this.constructor.name} disconnected`);
  }
}
