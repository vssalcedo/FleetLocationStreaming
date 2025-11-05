import { Command } from '@domusjs/core';
import { Coordinates } from '../../../../../shared/vo/coordinates.vo';

export class UpdateDriverLocationCommand implements Command {
  static readonly TYPE = 'UpdateDriverLocation';
  readonly type = UpdateDriverLocationCommand.TYPE;

  constructor(
    readonly driverId: string,
    readonly location: Coordinates
  ) {}
}
