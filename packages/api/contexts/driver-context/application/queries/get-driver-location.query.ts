import { Query } from '@domusjs/core';

export class GetDriverLocationQuery implements Query {
  static readonly TYPE = 'GetDriverLocation';
  readonly type = GetDriverLocationQuery.TYPE;

  constructor(public readonly driverId: string) {}
}
