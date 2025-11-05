import { Consumer, Kafka } from "kafkajs";
import { injectable, inject } from "tsyringe";
import { CommandBus } from "@domusjs/core";
import { Coordinates } from "../../../shared/vo/coordinates.vo";
import { UpdateDriverLocationCommand } from "../../application/commands/update-driver-location.command";

@injectable()
export class KafkaDriverLocationConsumer {

    private readonly consumer: Consumer;

    constructor(
        @inject('Kafka')
        private readonly kafka: Kafka,
        @inject('CommandBus')
        private readonly commandBus: CommandBus
    ) {
        this.consumer = this.kafka.consumer({ groupId: 'location-updater-group' });
    }

    async connect(): Promise<void> {
        await this.consumer.connect();
    }

    async subscribe(topic: string): Promise<void> {
        await this.consumer.subscribe({ topic, fromBeginning: false });

        await this.consumer.run({
            eachMessage: async ({ message }) => {
                try {
                    if (!message.value) return;

                    const event = JSON.parse(message.value.toString());
                    const driverId: string = event.driverId;
                    const coords = event.coords;

                    const coordinates = Coordinates.create({
                        latitude: coords.lat,
                        longitude: coords.lng
                    });

                    await this.commandBus.dispatch(
                        new UpdateDriverLocationCommand(driverId, coordinates)
                    )

                } catch (err) {
                    console.error('Failed to process driver location message:', err);
                }
            },
        });
    }

    async disconnect(): Promise<void> {
        await this.consumer.disconnect();
    }
}
