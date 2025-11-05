import { Coordinates } from '../../../../../shared/vo/coordinates.vo';

export interface DriverLocationRepository {
  get(driverId: string): Promise<(Coordinates & { updatedAt: number }) | null>;
}
