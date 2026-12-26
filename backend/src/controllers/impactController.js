import {
  calculateImpactPreview,
  listImpactRecords,
  saveImpactScenario,
  verifyImpactScenario,
} from '../services/impactService.js';

export async function getImpactRecords(_req, res) {
  try {
    const data = await listImpactRecords();
    res.json({ success: true, ...data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

export function previewImpact(req, res) {
  try {
    const preview = calculateImpactPreview(req.body);
    res.json({ success: true, data: preview });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
}

export async function createImpact(req, res) {
  try {
    const saved = await saveImpactScenario(req.body);
    res.status(201).json({ success: true, data: saved });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

export async function verifyImpact(req, res) {
  try {
    const updated = await verifyImpactScenario(req.params.id, req.body);
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Impact record not found' });
    }
    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}
