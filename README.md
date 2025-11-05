# Fleet Location Streaming

![Tracking Streaming](./screenshots/control_panel.png)

A simple, low-latency, DDD ready real-time tracking system for VTCs.

## Features
- Built using [DomusJS framework](https://github.com/domusjs/domusjs).
- Simple design. No auth required.
- Update driver location.
- Instantly retrieve current position from a driver.
- WebSocket-based streaming tracking.
- Route simulation script. Put your own routes with the polyline format and let the script simulate that route at constant speed.
- DDD ready. Expand your own contexts with your own business logic.
- Super efficient: Coordinates are pushed into a Kafka topic and sent to client subscriptions via WebSockets.
- Web interface: Simple web interface to stream drivers and see their location on a map.

## Installation

### Prerequisites

- Node.js (v18 or higher)
- pnpm, npm, yarn or any other package manager
- Redis
- Kafka. Installing kafka in a Docker container is recommended.

### Setup

1. Clone the repository

```bash
git clone git@github.com:vssalcedo/FleetLocationStreaming.git
cd tracking-streaming
```

2. Install dependencies

```bash
# API
cd packages/api
pnpm install

# Location updater worker
cd ../worker-location-updater
pnpm install

# Streaming worker
cd ../worker-stream-position
pnpm install

# Simulation script
cd ../../scripts
pnpm install
```

### Run

You'll need to run each service in a separate terminal:

**Terminal 1 - API**
```bash
cd packages/api
pnpm start:dev
```

**Terminal 2 - Location Updater Worker**
```bash
cd packages/worker-location-updater
pnpm start:dev
```

**Terminal 3 - Streaming Worker**
```bash
cd packages/worker-stream-position
pnpm start:dev
```

**Terminal 4 - Simulate a route**
```bash
cd scripts/simulation
node trip-simulation.js --routesFile=routes/route1.json --driverId={any-id-you-want}
```

### Web Interface

Open `web/index.html` in your browser. Alternatively, you can serve it with a simple HTTP server.


## High Level Design

- An API monolith with the driver bounded context. You may add more contexts like trips, users, etc.

- A worker that pushes location updates into a Redis database. This is in order to get instant updates of the current driver's location. For example: For assigning a trip or similar.

- A worker that consumes coordinates directly from a Kafka topic with minimal latency and streams to subscribed clients via WebSockets.

