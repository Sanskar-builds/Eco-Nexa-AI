import {
  listComplaints,
  createComplaint,
  assignComplaint,
  updateComplaintStatus,
  getActionHistory,
} from '../services/actionService.js';

export async function getComplaints(req, res) {
  try {
    const data = await listComplaints(req.query);
    res.json({ success: true, count: data.length, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

export async function submitComplaint(req, res) {
  try {
    const { title, location } = req.body;
    if (!title || !location) {
      return res.status(400).json({ success: false, message: 'title and location are required' });
    }
    const created = await createComplaint(req.body);
    req.app.get('io')?.emit('action:new_complaint', created);
    res.status(201).json({ success: true, data: created });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

export async function assignAction(req, res) {
  try {
    const { assigned_to } = req.body;
    if (!assigned_to) {
      return res.status(400).json({ success: false, message: 'assigned_to is required' });
    }
    const updated = await assignComplaint(req.params.id, req.body);
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Complaint not found' });
    }
    req.app.get('io')?.emit('action:updated', updated);
    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

export async function changeActionStatus(req, res) {
  try {
    const { status } = req.body;
    const allowed = ['Pending', 'In Progress', 'Resolved'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ success: false, message: `status must be one of: ${allowed.join(', ')}` });
    }
    const updated = await updateComplaintStatus(req.params.id, req.body);
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Complaint not found' });
    }
    req.app.get('io')?.emit('action:updated', updated);
    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

export async function listActionHistory(req, res) {
  try {
    const history = await getActionHistory(req.query.complaint_id);
    res.json({ success: true, data: history });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}
