import { Kafka, Consumer } from "kafkajs";
import WebSocket, { WebSocketServer } from "ws";

type ConnectionMap = Map<string, Set<WebSocket>>;

export class KafkaLocationStreamingWorker {
  private consumer: Consumer;
  private wss: WebSocketServer;
  private connections: ConnectionMap = new Map();

  constructor(
    private kafkaBrokers: string[],
    private groupId: string,
    private topic: string,
    private wsPort: number
  ) {
    const kafka = new Kafka({ brokers: kafkaBrokers });
    this.consumer = kafka.consumer({ groupId });
    this.wss = new WebSocketServer({ port: wsPort });
  }

  private setupWebSocket() {
    this.wss.on("connection", (ws, req) => {
      const url = new URL(req.url ?? "", "http://localhost");
      const driverIdsParam = url.searchParams.get("driverIds");

      if (!driverIdsParam) {
        ws.close();
        return;
      }

      const driverIds = driverIdsParam.split(",").map((id) => id.trim());

      for (const driverId of driverIds) {
        if (!this.connections.has(driverId)) this.connections.set(driverId, new Set());
        this.connections.get(driverId)!.add(ws);
      }

      // Heartbeat
      (ws as any).isAlive = true;
      ws.on("pong", () => {
        (ws as any).isAlive = true;
      });

      ws.on("close", () => {
        for (const driverId of driverIds) {
          this.connections.get(driverId)?.delete(ws);
        }
      });
    });

    // Heartbeat loop
    setInterval(() => {
      this.wss.clients.forEach((ws) => {
        if (!(ws as any).isAlive) {
          ws.terminate();
          return;
        }
        (ws as any).isAlive = false;
        ws.ping();
      });
    }, 30000);

    console.log(`🌐 WebSocket server listening on port ${this.wsPort}`);
  }

  private async setupKafkaConsumer() {
    await this.consumer.connect();
    await this.consumer.subscribe({ topic: this.topic });

    await this.consumer.run({
      eachMessage: async ({ message }) => {
        if (!message.value) return;
        const event = JSON.parse(message.value.toString());

        const { driverId } = event;
        const clients = this.connections.get(driverId);
        if (clients) {
          for (const ws of clients) {
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify(event));
            }
          }
        }
      },
    });

    console.log(`Subscribed to Kafka topic "${this.topic}"`);
  }

  async start() {
    this.setupWebSocket();
    await this.setupKafkaConsumer();
  }

  async disconnect() {
    console.log("Shutting down worker...");

    this.wss.clients.forEach((ws) => {
      ws.close(1001, "Server shutting down");
    });

    this.wss.close(() => {
      console.log("WebSocket server closed");
    });

    try {
      await this.consumer.disconnect();
      console.log("Kafka consumer disconnected");
    } catch (err) {
      console.error("Error disconnecting Kafka consumer:", err);
    }
  }
}
