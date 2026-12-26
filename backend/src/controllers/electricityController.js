import { getElectricityRecords, createElectricityRecord } from '../services/trackingService.js';

export async function listElectricity(req, res) {
  try {
    const records = await getElectricityRecords(req.query);
    const totalKwh = records.reduce((s, r) => s + Number(r.kwh_used), 0);
    const alerts = records.filter((r) => r.is_unusual);
    res.json({ success: true, summary: { total_kwh: +totalKwh.toFixed(2), alerts_count: alerts.length }, data: records });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

export async function listUnusualElectricity(req, res) {
  try {
    const records = await getElectricityRecords(req.query);
    const unusual = records.filter((r) => r.is_unusual);
    res.json({ success: true, count: unusual.length, data: unusual });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

export async function addElectricity(req, res) {
  try {
    const { room_number, month, kwh_used } = req.body;
    if (!room_number || !month || kwh_used === undefined) {
      return res.status(400).json({ success: false, message: 'room_number, month, and kwh_used are required' });
    }
    const created = await createElectricityRecord(req.body);
    req.app.get('io')?.emit('iot:electricity', created);
    res.status(201).json({ success: true, data: created });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}
