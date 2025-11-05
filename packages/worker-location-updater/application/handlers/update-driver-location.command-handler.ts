import { injectable, inject } from "tsyringe";
import { CommandHandler } from "@domusjs/core";
import { UpdateDriverLocationCommand } from "../commands/update-driver-location.command";
import { DriverLocationRepository } from "../interfaces/driver-location.repository";

@injectable()
export class UpdateDriverLocationCommandHandler
    implements CommandHandler<UpdateDriverLocationCommand, void> {
    constructor(
        @inject('DriverLocationRepository')
        private readonly driverLocationRepository: DriverLocationRepository
    ) { }

    async execute(command: UpdateDriverLocationCommand): Promise<void> {
        const { driverId, location } = command;
        await this.driverLocationRepository.update(driverId, location);
    }
}
