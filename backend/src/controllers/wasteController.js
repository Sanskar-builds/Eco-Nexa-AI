import { getWasteRecords, createWasteRecord } from '../services/trackingService.js';

export async function listWaste(req, res) {
  try {
    const records = await getWasteRecords(req.query);
    const wetKg = records.reduce((s, r) => s + Number(r.wet_waste_kg), 0);
    const dryKg = records.reduce((s, r) => s + Number(r.dry_waste_kg), 0);
    const recyclableKg = records.reduce((s, r) => s + Number(r.recyclable_kg), 0);
    res.json({
      success: true,
      summary: {
        total_wet_kg: +wetKg.toFixed(2),
        total_dry_kg: +dryKg.toFixed(2),
        total_recyclable_kg: +recyclableKg.toFixed(2),
        recycling_opportunities: [
          'Compost wet canteen waste into campus garden fertilizer',
          'Send sorted dry paper & plastic to campus Material Recovery Facility (MRF)',
        ],
      },
      data: records,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

export async function addWaste(req, res) {
  try {
    if (req.body.wet_waste_kg === undefined && req.body.dry_waste_kg === undefined) {
      return res.status(400).json({ success: false, message: 'wet_waste_kg or dry_waste_kg is required' });
    }
    const created = await createWasteRecord(req.body);
    req.app.get('io')?.emit('iot:waste', created);
    res.status(201).json({ success: true, data: created });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}
