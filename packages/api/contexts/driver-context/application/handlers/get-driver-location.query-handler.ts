import { NotFoundError, QueryHandler } from "@domusjs/core";
import { injectable, inject } from "tsyringe";
import { GetDriverLocationQuery } from "../queries/get-driver-location.query";
import { DriverLocationRepository } from "../repos/driver-location.repository";
import { DriverLocationDto } from "../dtos/driver-location.dto";

@injectable()
export class GetDriverLocationQueryHandler implements QueryHandler<GetDriverLocationQuery, DriverLocationDto | null> {
  constructor(
    @inject('DriverLocationRepository')
    private readonly driverLocationRepository: DriverLocationRepository
  ) {}

  async execute(query: GetDriverLocationQuery): Promise<DriverLocationDto | null> {
    const { driverId } = query;
    const coords = await this.driverLocationRepository.get(driverId);

    if (!coords) {
      throw new NotFoundError('Driver Not Found', 'DRIVER_NOT_FOUND')
    }

    return {
      latitude: coords.props.latitude,
      longitude: coords.props.longitude,
      updatedAt: coords.updatedAt
    };
  }
}
