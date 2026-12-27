/**
 * EcoCampus AI — Smart Dustbin IoT Waste Simulator
 * Simulates 5 campus dustbins and broadcasts live fill/waste telemetry via Socket.IO.
 */
import { createAutoComplaintIfMissing } from '../services/actionService.js';

const DUSTBINS = [
  { dustbinId: 'BIN-01', name: 'CS Department Dustbin', location: 'Block A - CSE Ground Floor', type: 'mixed' },
  { dustbinId: 'BIN-02', name: 'Hostel A Dustbin', location: 'Boys Hostel A - Entrance', type: 'mixed' },
  { dustbinId: 'BIN-03', name: 'Canteen Dustbin', location: 'Main Campus Canteen', type: 'wet' },
  { dustbinId: 'BIN-04', name: 'Library Dustbin', location: 'Central Library - Reading Hall', type: 'dry' },
  { dustbinId: 'BIN-05', name: 'Admin Block Dustbin', location: 'Admin Building - Lobby', type: 'mixed' },
];

function randomFloat(min, max, decimals = 2) {
  return Number((min + Math.random() * (max - min)).toFixed(decimals));
}

function generateDustbinReading(bin) {
  const fillLevel = Math.floor(Math.random() * 101); // 0 to 100%
  const isFull = fillLevel > 85;

  // Generate realistic wet/dry weights based on bin type and fill level
  const baseWeight = Number(((fillLevel / 100) * 25).toFixed(2));
  let wetWaste = 0;
  let dryWaste = 0;

  if (bin.type === 'wet') {
    wetWaste = randomFloat(baseWeight * 0.7, baseWeight + 2);
    dryWaste = randomFloat(0, 1.5);
  } else if (bin.type === 'dry') {
    wetWaste = randomFloat(0, 0.8);
    dryWaste = randomFloat(baseWeight * 0.7, baseWeight + 2);
  } else {
    wetWaste = randomFloat(baseWeight * 0.35, baseWeight * 0.65);
    dryWaste = randomFloat(baseWeight * 0.35, baseWeight * 0.65);
  }

  const totalWaste = Number((wetWaste + dryWaste).toFixed(2));
  const status = isFull ? 'Needs Cleaning' : 'Normal';

  return {
    dustbinId: bin.dustbinId,
    name: bin.name,
    location: bin.location,
    type: bin.type,
    fillLevel,
    isFull,
    wetWaste,
    dryWaste,
    totalWaste,
    status,
    timestamp: new Date().toISOString(),
  };
}

/**
 * Starts the 10-second IoT waste simulation and emits updates on "waste-live-data".
 * @param {import('socket.io').Server} io
 */
export function startWasteSimulator(io) {
  const emitReadings = () => {
    const payload = DUSTBINS.map(generateDustbinReading);
    io.emit('waste-live-data', payload);

    // Send an easy-English auto-complaint & WhatsApp alert once per full dustbin (>85%)
    payload
      .filter((bin) => bin.isFull)
      .forEach((bin) => {
        createAutoComplaintIfMissing({
          location: bin.location,
          title: `Dustbin Full: ${bin.name}`,
          category: 'waste_overflow',
          description: `${bin.name} at ${bin.location} is ${bin.fillLevel}% full (${bin.totalWaste} kg). Please empty it soon.`,
          priority: 'high',
          io,
        }).catch(() => {});
      });
  };

  // Emit once immediately on startup, then every 10 seconds
  emitReadings();
  const intervalId = setInterval(emitReadings, 10000);
  console.log('[Waste Simulator] Started (emitting "waste-live-data" every 10s for 5 dustbins)');

  return intervalId;
}
