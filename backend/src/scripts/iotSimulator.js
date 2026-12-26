const BASE_URL = process.env.API_URL || 'http://localhost:5000/api';
const INTERVAL_MS = Number(process.env.SIM_INTERVAL_MS || 5000);

const DEPARTMENTS = [
  { id: 1, room: 'Lab-101', tank: 'Tank-A1' },
  { id: 2, room: 'Workshop-02', tank: 'Tank-B1' },
  { id: 3, room: 'VLSI-Lab', tank: 'Tank-C1' },
  { id: 4, room: 'CAD-Hall', tank: 'Tank-D1' },
];

function rand(min, max) {
  return Math.round(min + Math.random() * (max - min));
}

async function postJson(path, body) {
  const res = await fetch(`${BASE_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return res.json();
}

async function tick() {
  const dept = DEPARTMENTS[rand(0, DEPARTMENTS.length - 1)];
  const now = new Date();
  const month = now.toISOString().slice(0, 7);
  const date = now.toISOString().slice(0, 10);

  // Occasionally trigger an unusual spike or leakage for live demo impact
  const spike = Math.random() < 0.25;
  const leak = Math.random() < 0.2;

  try {
    const occupancy = Math.random() < 0.4 ? 0 : rand(5, 30);
    const fanOn = Math.random() < 0.7;
    const watts = fanOn ? rand(75, 380) : rand(5, 20);

    const elec = await postJson('/electricity', {
      department_id: dept.id,
      room_number: dept.room,
      month,
      kwh_used: spike ? rand(2300, 2700) : rand(1400, 1950),
      baseline_kwh: 1800,
      watts,
      occupancy,
    });

    const water = await postJson('/water', {
      department_id: dept.id,
      tank_name: dept.tank,
      tank_level_percent: leak ? rand(20, 35) : rand(55, 95),
      liters_consumed: rand(2800, 6200),
      liters_wasted: leak ? rand(700, 1600) : rand(50, 220),
      leakage_detected: leak,
      record_date: date,
    });

    const waste = await postJson('/waste', {
      department_id: dept.id,
      wet_waste_kg: rand(10, 24),
      dry_waste_kg: rand(14, 30),
      record_date: date,
      notes: 'Live IoT smart-bin update',
    });

    console.log(
      `[IoT Sim] Dept ${dept.id} (${dept.room}) | Elec: ${elec.data?.kwh_used} kWh${elec.data?.is_unusual ? ' [ALERT]' : ''} | Water: ${water.data?.tank_level_percent}%${water.data?.leakage_detected ? ' [LEAK]' : ''} | Waste: ${waste.data?.wet_waste_kg}kg/${waste.data?.dry_waste_kg}kg`
    );
  } catch (err) {
    console.error('[IoT Sim] Failed to reach backend:', err.message);
  }
}

console.log(`[IoT Sim] Streaming live sensor data to ${BASE_URL} every ${INTERVAL_MS / 1000}s...`);
tick();
setInterval(tick, INTERVAL_MS);
