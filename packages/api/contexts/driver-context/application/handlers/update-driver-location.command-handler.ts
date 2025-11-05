import { injectable, inject } from "tsyringe";
import { CommandHandler } from "@domusjs/core";
import { UpdateDriverLocationCommand } from "../commands/update-driver-location.command";
import { DriverLocationProducer } from '../interfaces/update-driver-location.producer';

@injectable()
export class UpdateDriverLocationCommandHandler
    implements CommandHandler<UpdateDriverLocationCommand, void> {
    constructor(
        @inject('DriverLocationProducer')
        private readonly producer: DriverLocationProducer
    ) { }

    async execute(command: UpdateDriverLocationCommand): Promise<void> {
        const { driverId, location } = command;
        
        await this.producer.publish(driverId, location.latitude(), location.longitude());
    }
}
