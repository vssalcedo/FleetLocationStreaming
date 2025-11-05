import fs from "fs";
import axios from "axios";
import polyline from "@mapbox/polyline";


// Haversine Formula
function calculateDistance(lat1, lng1, lat2, lng2) {
  const R = 6371000; // Earth radius in meters
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}


// Interpolate a point between two coordinates at a given distance ratio (0 to 1)
function interpolatePoint(lat1, lng1, lat2, lng2, t) {
  const lat = lat1 + (lat2 - lat1) * t;
  const lng = lng1 + (lng2 - lng1) * t;
  return { lat, lng };
}


// Generate points along the route at constant speed intervals
function generatePointsAtConstantSpeed(coords, totalDistance, interval, duration) {
  const totalUpdates = Math.floor(duration / interval);
  const distancePerUpdate = totalDistance / totalUpdates;
  
  const points = [];
  let accumulatedDistance = 0;
  let nextTargetDistance = distancePerUpdate;
  let currentSegmentIndex = 0;
  
  // Always include starting point
  points.push({ ...coords[0] });
  
  while (currentSegmentIndex < coords.length - 1 && points.length <= totalUpdates) {
    const currentPoint = coords[currentSegmentIndex];
    const nextPoint = coords[currentSegmentIndex + 1];
    const segmentDistance = calculateDistance(
      currentPoint.lat,
      currentPoint.lng,
      nextPoint.lat,
      nextPoint.lng
    );
    
    const segmentStartDistance = accumulatedDistance;
    const segmentEndDistance = accumulatedDistance + segmentDistance;
    
    // Generate all points that should be in this segment
    while (nextTargetDistance <= segmentEndDistance && points.length <= totalUpdates) {
      const distanceInSegment = nextTargetDistance - segmentStartDistance;
      const t = segmentDistance > 0 ? distanceInSegment / segmentDistance : 0;
      const clampedT = Math.min(Math.max(t, 0), 1);
      
      const point = interpolatePoint(
        currentPoint.lat,
        currentPoint.lng,
        nextPoint.lat,
        nextPoint.lng,
        clampedT
      );
      points.push(point);
      
      nextTargetDistance += distancePerUpdate;
    }
    
    accumulatedDistance = segmentEndDistance;
    currentSegmentIndex++;
  }
  
  // Always include the last point if we haven't reached it
  if (points.length > 0) {
    const lastPoint = coords[coords.length - 1];
    const lastAddedPoint = points[points.length - 1];
    const distanceToEnd = calculateDistance(
      lastAddedPoint.lat,
      lastAddedPoint.lng,
      lastPoint.lat,
      lastPoint.lng
    );
    
    // Only add if it's significantly different (more than 1 meter)
    if (distanceToEnd > 1) {
      points.push({ ...lastPoint });
    }
  }
  
  return points;
}


// Simulates a trip sending travel updates every 5 seconds at constant speed
async function simulateTrip(driverId, route) {
  const { polyline: encoded, duration } = route;

  const decodedCoords = polyline.decode(encoded).map(([lat, lng]) => ({ lat, lng }));

  // Calculate total distance of the route
  let totalDistance = 0;
  for (let i = 0; i < decodedCoords.length - 1; i++) {
    const c1 = decodedCoords[i];
    const c2 = decodedCoords[i + 1];
    totalDistance += calculateDistance(c1.lat, c1.lng, c2.lat, c2.lng);
  }

  const interval = 5; // seconds
  const constantSpeed = totalDistance / duration; // m/s
  const distancePerUpdate = constantSpeed * interval;

  console.log(
    `Route stats: ${totalDistance.toFixed(2)}m total, ${duration}s duration, ${constantSpeed.toFixed(2)} m/s constant speed`
  );

  // Generate points at constant speed intervals
  const simulatedPoints = generatePointsAtConstantSpeed(
    decodedCoords,
    totalDistance,
    interval,
    duration
  );

  console.log(
    `Starting trip for driver ${driverId}, ${simulatedPoints.length} updates planned (${distancePerUpdate.toFixed(2)}m per update, ${interval}s interval)`
  );

  for (let i = 0; i < simulatedPoints.length; i++) {
    const { lat, lng } = simulatedPoints[i];
    try {
      const res = await axios.post(
        `http://localhost:3000/drivers/${driverId}/location`,
        { latitude: lat, longitude: lng },
        { headers: { "Content-Type": "application/json" } }
      );

      if (res.status === 200) {
        console.log(`Sent update ${i + 1}/${simulatedPoints.length}: ${lat},${lng}`);
      } else {
        console.error(`Unexpected status ${res.status}`);
      }
    } catch (err) {
      console.error("Error sending update:", err.message);
    }

    await new Promise((resolve) => setTimeout(resolve, interval * 1000));
  }

  console.log("✅ Trip finished!");
}

async function main() {
  const args = process.argv.slice(2);
  const routesFileArg = args.find((a) => a.startsWith("--routesFile="));
  const driverIdArg = args.find((a) => a.startsWith("--driverId="));
  const indexArg = args.find((a) => a.startsWith("--index="));

  if (!routesFileArg || !driverIdArg) {
    console.error("Usage: node simulate.js --routesFile=routes.json --driverId=123 [--index=0]");
    process.exit(1);
  }

  const routesFile = routesFileArg.split("=")[1];
  const driverId = driverIdArg.split("=")[1];
  const routeIndex = indexArg ? parseInt(indexArg.split("=")[1], 10) : 0;

  const routes = JSON.parse(fs.readFileSync(routesFile, "utf8"));

  if (!Array.isArray(routes) || routes.length === 0) {
    console.error("No routes found in file");
    process.exit(1);
  }

  if (routeIndex < 0 || routeIndex >= routes.length) {
    console.error(`Invalid index. File has ${routes.length} routes, but index=${routeIndex}`);
    process.exit(1);
  }

  const route = routes[routeIndex];
  if (!route.polyline || !route.duration) {
    console.error("Route must have polyline and duration");
    process.exit(1);
  }

  await simulateTrip(driverId, route);
}

main();
