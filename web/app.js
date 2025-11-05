// Script that handles driver movements along the map.
// Supports CSS transitions to make movements smooth.
// Recreates the websocket connection after adding/removing drivers. So everything is up-to-date.



const map = L.map('map').setView([40.4168, -3.7038], 13); // Madrid

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenStreetMap contributors'
}).addTo(map);


// After a zoomin/zoomout animation, the marker slowly moves to the current position.
// This function makes this transition instant.

function handleZoomChange() {
    state.drivers.forEach((driver, driverId) => {
        if (driver.currentAnimation) {
            
            const anim = driver.currentAnimation;
            if (anim.start && anim.target && anim.startTime && anim.duration) {
                const now = Date.now();
                const elapsed = now - anim.startTime;
                const remainingDuration = Math.max(50, anim.duration - elapsed);
                const progress = Math.min(elapsed / anim.duration, 1);
                
                // Calculate current position
                const currentLat = anim.start.lat + (anim.target.lat - anim.start.lat) * progress;
                const currentLng = anim.start.lng + (anim.target.lng - anim.start.lng) * progress;
                
                // Cancel any ongoing animation
                if (anim.timeoutId) {
                    clearTimeout(anim.timeoutId);
                }
                if (anim.rafId) {
                    cancelAnimationFrame(anim.rafId);
                }
                
                // Remove CSS transition temporarily for instant movement
                if (driver.marker._icon && L.DomUtil && L.DomUtil.TRANSITION) {
                    const transitionProperty = L.DomUtil.TRANSITION;
                    driver.marker._icon.style[transitionProperty] = 'none';
                    if (driver.marker._shadow) {
                        driver.marker._shadow.style[transitionProperty] = 'none';
                    }
                }
                
                // Move instantly to current calculated position
                driver.marker.setLatLng([currentLat, currentLng]);
                
                // Update last position to current position
                driver.lastPosition = { lat: currentLat, lng: currentLng };
                
                // Update animation state to continue from current position
                anim.start = { lat: currentLat, lng: currentLng };
                anim.startTime = now;
                anim.duration = remainingDuration;
                
                // Restore animation from new position
                const hasTransition = L.DomUtil && L.DomUtil.TRANSITION && driver.marker._icon;
                
                if (hasTransition) {
                    // Using CSS transitions
                    const transitionProperty = L.DomUtil.TRANSITION;
                    const transition = `all ${remainingDuration}ms linear`;
                    driver.marker._icon.style[transitionProperty] = transition;
                    if (driver.marker._shadow) {
                        driver.marker._shadow.style[transitionProperty] = transition;
                    }
                    // Update the marker position again to trigger transition from new start
                    driver.marker.setLatLng([anim.target.lat, anim.target.lng]);
                    
                    // Restore timeout
                    anim.timeoutId = setTimeout(() => {
                        driver.lastPosition = { lat: anim.target.lat, lng: anim.target.lng };
                        driver.currentAnimation = null;
                        if (driver.queue.length > 0) {
                            processDriverQueue(driverId);
                        }
                    }, remainingDuration);
                } else {
                    // Using requestAnimationFrame - restart animation
                    const startLat = currentLat;
                    const startLng = currentLng;
                    const deltaLat = anim.target.lat - startLat;
                    const deltaLng = anim.target.lng - startLng;
                    const startTime = now;
                    
                    function animate() {
                        const now = Date.now();
                        const elapsed = now - startTime;
                        const progress = Math.min(elapsed / remainingDuration, 1);
                        
                        const currentLat = startLat + deltaLat * progress;
                        const currentLng = startLng + deltaLng * progress;
                        
                        driver.marker.setLatLng([currentLat, currentLng]);
                        
                        if (progress < 1) {
                            driver.currentAnimation.rafId = requestAnimationFrame(animate);
                        } else {
                            driver.lastPosition = { lat: anim.target.lat, lng: anim.target.lng };
                            driver.currentAnimation = null;
                            if (driver.queue.length > 0) {
                                processDriverQueue(driverId);
                            }
                        }
                    }
                    
                    animate();
                }
            }
        }
    });
}

map.on('zoomstart', handleZoomChange);
map.on('zoomend', handleZoomChange);

const state = {
    drivers: new Map(),
    activeDriverIds: new Set(),
    websocket: null
};

function generateRandomColor() {
    const hue = Math.floor(Math.random() * 360);
    const saturation = 70 + Math.floor(Math.random() * 30);
    const lightness = 50 + Math.floor(Math.random() * 20);
    return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
}

function createWebSocket(driverIds) {
   
    if (state.websocket) {
        state.websocket.close();
    }
    
    if (driverIds.length === 0) {
        return;
    }
    
    const driverIdsParam = Array.from(driverIds).join(',');
    const wsUrl = `ws://localhost:4000?driverIds=${driverIdsParam}`;
    
    state.websocket = new WebSocket(wsUrl);
    
    state.websocket.onopen = () => {
        updateActiveDriversDisplay();
    };
    
    state.websocket.onmessage = (event) => {
        try {
            const data = JSON.parse(event.data);
            const { driverId, coords } = data;
            
            if (!driverId || !coords) {
                console.warn('Invalid data format:', data);
                return;
            }
            
            handleDriverUpdate(driverId, coords);
        } catch (error) {
            console.error('Error parsing WebSocket message:', error);
        }
    };
    
    state.websocket.onerror = (error) => {
        console.error('WebSocket error:', error);
    };
}


function handleDriverUpdate(driverId, coords) {
    const currentTimestamp = Date.now();
    let driver = state.drivers.get(driverId);
    
    // Create driver entry if it doesn't exist
    if (!driver) {

        const driverColor = generateRandomColor();
        
        const marker = L.marker([coords.lat, coords.lng], {
            icon: L.divIcon({
                className: 'driver-marker',
                html: `<div style="
                    width: 20px;
                    height: 20px;
                    background-color: ${driverColor};
                    border: 2px solid white;
                    border-radius: 50%;
                    box-shadow: 0 2px 4px rgba(0,0,0,0.3);
                "></div>`,
                iconSize: [20, 20],
                iconAnchor: [10, 10]
            })
        }).addTo(map);
        
        marker.bindPopup(`Driver: ${driverId}`).openPopup();
        
        driver = {
            marker,
            queue: [],
            currentAnimation: null,
            lastPosition: { lat: coords.lat, lng: coords.lng },
            lastTimestamp: currentTimestamp,
            color: driverColor
        };
        
        state.drivers.set(driverId, driver);
        // For the first update, we don't have a previous position to calculate speed
        // So we wait for the next update
        return;
    }
    
    // Calculate speed based on time difference and distance
    const timeDelta = (currentTimestamp - driver.lastTimestamp) / 1000; // Convert to seconds
    const distance = calculateDistance(
        driver.lastPosition.lat, 
        driver.lastPosition.lng, 
        coords.lat, 
        coords.lng
    );
    
    // Calculate speed in m/s
    // If timeDelta is very small (less than 10ms), use a default speed to avoid division issues
    const speed = timeDelta > 0.01 ? distance / timeDelta : 20; // Default to 20 m/s if time is too small
    
    driver.lastTimestamp = currentTimestamp;
    
    driver.queue.push({
        lat: coords.lat,
        lng: coords.lng,
        speed: speed
    });
    
    // Start processing queue if not already processing
    if (!driver.currentAnimation) {
        processDriverQueue(driverId);
    }
}

function processDriverQueue(driverId) {
    const driver = state.drivers.get(driverId);
    if (!driver || driver.queue.length === 0) {
        if (driver) {
            driver.currentAnimation = null;
        }
        return;
    }
    
    const target = driver.queue.shift();
    const start = driver.lastPosition;
    const distance = calculateDistance(start.lat, start.lng, target.lat, target.lng);
    
    // Calculate animation duration based on speed (meters per second)
    // Duration in milliseconds = (distance / speed) * 1000
    const duration = Math.max(50, (distance / target.speed) * 1000); // Minimum 50ms
    
    const hasTransition = L.DomUtil && L.DomUtil.TRANSITION;
    
    if (hasTransition && driver.marker._icon) {
        const transitionProperty = L.DomUtil.TRANSITION;
        const transition = `all ${duration}ms linear`;
        
        driver.marker._icon.style[transitionProperty] = transition;
        if (driver.marker._shadow) {
            driver.marker._shadow.style[transitionProperty] = transition;
        }
        
        // Move marker to target position (CSS transition will handle the animation)
        driver.marker.setLatLng([target.lat, target.lng]);
        
        const startTime = Date.now();
        
        // data for zoom handling
        driver.currentAnimation = {
            timeoutId: setTimeout(() => {
                // Animation complete
                driver.lastPosition = { lat: target.lat, lng: target.lng };
                driver.currentAnimation = null;
                
                // Process next item in queue
                if (driver.queue.length > 0) {
                    processDriverQueue(driverId);
                }
            }, duration),
            start: { ...start },
            target: { ...target },
            startTime: startTime,
            duration: duration
        };
    } else {
        
        const startTime = Date.now();
        const startLat = start.lat;
        const startLng = start.lng;
        const deltaLat = target.lat - startLat;
        const deltaLng = target.lng - startLng;
        
        // data for zoom handling
        driver.currentAnimation = {
            start: { lat: startLat, lng: startLng },
            target: { lat: target.lat, lng: target.lng },
            startTime: startTime,
            duration: duration
        };
        
        function animate() {
            const now = Date.now();
            const elapsed = now - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            const currentLat = startLat + deltaLat * progress;
            const currentLng = startLng + deltaLng * progress;
            
            driver.marker.setLatLng([currentLat, currentLng]);
            
            if (progress < 1) {
                // Update rafId in animation object
                driver.currentAnimation.rafId = requestAnimationFrame(animate);
            } else {
                // Animation complete
                driver.lastPosition = { lat: target.lat, lng: target.lng };
                driver.currentAnimation = null;
                
                // Process next item in queue
                if (driver.queue.length > 0) {
                    processDriverQueue(driverId);
                }
            }
        }
        
        animate();
    }
}

// Calculate distance between two coordinates (Haversine formula)
function calculateDistance(lat1, lng1, lat2, lng2) {
    const R = 6371000; // Earth radius in meters
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = 
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}


const driverIdInput = document.getElementById('driverId');
const streamBtn = document.getElementById('streamBtn');
const activeDriversDisplay = document.getElementById('activeDrivers');

streamBtn.addEventListener('click', () => {
    const driverId = driverIdInput.value.trim();
    
    if (!driverId) {
        alert('Please enter a driver ID');
        return;
    }
    
    state.activeDriverIds.add(driverId);
    
    driverIdInput.value = '';
    
    // Recreate WebSocket with all active drivers
    createWebSocket(state.activeDriverIds);
});


// Update active drivers display
function updateActiveDriversDisplay() {
    if (state.activeDriverIds.size === 0) {
        activeDriversDisplay.innerHTML = '<p class="text-sm text-gray-500">No drivers streaming</p>';
        return;
    }
    
    const driversList = Array.from(state.activeDriverIds).map(id => {
        return `
            <div class="flex items-center justify-between bg-white p-2 rounded border border-gray-200">
                <span class="text-sm">${id}</span>
                <button 
                    class="text-red-500 hover:text-red-700 text-xs font-semibold"
                    onclick="removeDriver('${id}')"
                >
                    Remove
                </button>
            </div>
        `;
    }).join('');
    
    activeDriversDisplay.innerHTML = driversList;
}

window.removeDriver = function(driverId) {
    state.activeDriverIds.delete(driverId);
    
    // Remove marker from map
    const driver = state.drivers.get(driverId);
    if (driver) {
        // Stop any ongoing animation
        if (driver.currentAnimation) {
            if (driver.currentAnimation.timeoutId) {
                clearTimeout(driver.currentAnimation.timeoutId);
            }
            if (driver.currentAnimation.rafId) {
                cancelAnimationFrame(driver.currentAnimation.rafId);
            }
        }
        map.removeLayer(driver.marker);
        state.drivers.delete(driverId);
    }
    
    // Recreate WebSocket with remaining drivers
    if (state.activeDriverIds.size > 0) {
        createWebSocket(state.activeDriverIds);
    } else {
        if (state.websocket) {
            state.websocket.close();
            state.websocket = null;
        }
    }
    
    updateActiveDriversDisplay();
};

