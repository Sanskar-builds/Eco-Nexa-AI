import { getWaterRecords, createWaterRecord } from '../services/trackingService.js';

export async function listWater(req, res) {
  try {
    const records = await getWaterRecords(req.query);
    const totalConsumed = records.reduce((s, r) => s + Number(r.liters_consumed), 0);
    const totalWasted = records.reduce((s, r) => s + Number(r.liters_wasted), 0);
    const leakages = records.filter((r) => r.leakage_detected);
    res.json({
      success: true,
      summary: {
        total_liters_consumed: +totalConsumed.toFixed(2),
        total_liters_wasted: +totalWasted.toFixed(2),
        leakages_count: leakages.length,
      },
      data: records,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

export async function listWaterLeakages(req, res) {
  try {
    const records = await getWaterRecords({ ...req.query, leakage_only: 'true' });
    res.json({ success: true, count: records.length, data: records });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

export async function listWaterTanks(_req, res) {
  try {
    const records = await getWaterRecords();
    const latestByTank = Object.values(
      records.reduce((acc, r) => {
        if (!acc[r.tank_name]) acc[r.tank_name] = r;
        return acc;
      }, {})
    );
    res.json({ success: true, count: latestByTank.length, data: latestByTank });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

export async function addWater(req, res) {
  try {
    if (req.body.liters_consumed === undefined) {
      return res.status(400).json({ success: false, message: 'liters_consumed is required' });
    }
    const created = await createWaterRecord(req.body);
    req.app.get('io')?.emit('iot:water', created);
    res.status(201).json({ success: true, data: created });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}
