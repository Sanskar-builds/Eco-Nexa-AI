import { evaluateClassroomPower } from '../services/classroomEnergyService.js';
import { detectApplianceState } from '../services/trackingService.js';
import { createAutoComplaintIfMissing } from '../services/actionService.js';

const TANKS = [
  { department_id: 1, department_code: 'CSE', tank_name: 'Tank-A1', location: 'Block A Roof' },
  { department_id: 2, department_code: 'MECH', tank_name: 'Tank-B1', location: 'Block B Roof' },
  { department_id: 3, department_code: 'ECE', tank_name: 'Tank-C1', location: 'Block C Roof' },
  { department_id: 4, department_code: 'CIVIL', tank_name: 'Tank-D1', location: 'Block D Roof' },
];

const CLASSROOMS = [
  { department_id: 1, department_code: 'CSE', room_number: 'Lab-101' },
  { department_id: 2, department_code: 'MECH', room_number: 'Workshop-02' },
  { department_id: 3, department_code: 'ECE', room_number: 'VLSI-Lab' },
  { department_id: 4, department_code: 'CIVIL', room_number: 'CAD-Hall' },
];

function rand(min, max) {
  return Math.round(min + Math.random() * (max - min));
}

/**
 * Starts automatic 10-second live Water & Electricity simulation on server startup.
 * Emits "water-live-data", "water-leakage-alert", "electricity-live-data", and "classroom-power-alert".
 * @param {import('socket.io').Server} io
 */
export function startWaterAndPowerSimulator(io) {
  const emitLiveTelemetry = () => {
    const timestamp = new Date().toISOString();

    // 1. Live Water Tank Telemetry
    const waterReadings = TANKS.map((t) => {
      const isLeak = Math.random() < 0.2;
      const tank_level_percent = isLeak ? rand(22, 38) : rand(58, 95);
      const liters_consumed = rand(2600, 6200);
      const liters_wasted = isLeak ? rand(650, 1500) : rand(40, 220);
      const leakage_detected = liters_wasted > 500 || tank_level_percent < 30;

      const reading = {
        ...t,
        tank_level_percent,
        liters_consumed,
        liters_wasted,
        leakage_detected,
        status: leakage_detected ? 'Leakage Alert' : 'Normal',
        timestamp,
      };

      if (leakage_detected) {
        const message = `Leakage detected in ${t.tank_name} (${t.department_code}): ${liters_wasted} L wasted, tank at ${tank_level_percent}%`;
        io.emit('water-leakage-alert', { ...reading, message });
        createAutoComplaintIfMissing({
          location: `${t.tank_name} (${t.location})`,
          title: `Auto-Alert: Water leakage in ${t.tank_name}`,
          category: 'water_wastage',
          description: message,
          department_id: t.department_id,
          priority: 'critical',
          io,
        }).catch(() => {});
      }

      return reading;
    });

    io.emit('water-live-data', waterReadings);

    // 2. Live Electricity + Fan ON/OFF + Classroom Schedule Cross-Check
    const electricityReadings = CLASSROOMS.map((c) => {
      const watts = Math.random() < 0.25 ? 0 : rand(3, 420);
      const occupancy = watts === 0 ? 0 : Math.random() < 0.35 ? 0 : rand(5, 30);
      const appliance = detectApplianceState({ watts, occupancy });
      const scheduleCheck = evaluateClassroomPower({
        room_number: c.room_number,
        watts,
        timestamp,
        io,
      });

      return {
        ...c,
        kwh_used: +(watts * 0.24 * 30 / 1000 * 100).toFixed(1),
        ...appliance,
        schedule_check: scheduleCheck,
        timestamp,
      };
    });

    io.emit('electricity-live-data', electricityReadings);
  };

  emitLiveTelemetry();
  const intervalId = setInterval(emitLiveTelemetry, 10000);
  console.log('[Water & Power Simulator] Started (emitting "water-live-data" & "electricity-live-data" every 10s)');

  return intervalId;
}
