import WebSocket from "ws";

const driverIds = [
  "6ce90780-c74e-4866-b599-205549887444",
  "2df4a555-5036-4095-ab56-2db7c4142454",
  "788b55ec-b401-46b5-afdf-a26682fc507f"
];

const wsUrl = `ws://localhost:4000?driverIds=${driverIds.join(",")}`;

const ws = new WebSocket(wsUrl);

ws.on("open", () => {
  console.log("✅ Connected to WebSocket server");
});

ws.on("message", (message) => {
  try {
    const event = JSON.parse(message.toString());
    console.log("Received event:", event);
  } catch (err) {
    console.error("Error parsing message:", err);
  }
});

ws.on("close", () => {
  console.log("Connection closed");
});

ws.on("error", (err) => {
  console.error("WebSocket error:", err);
});
