import { Coordinates } from '../../../shared/vo/coordinates.vo';

export interface DriverLocationRepository {
  update(driverId: string, location: Coordinates): Promise<void>;
}
