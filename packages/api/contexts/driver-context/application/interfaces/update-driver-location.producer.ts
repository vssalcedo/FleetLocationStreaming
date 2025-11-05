export interface DriverLocationProducer {
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  publish(driverId: string, lat: number, lng: number): Promise<void>;
}
