import {
  listComplaints,
  createComplaint,
  assignComplaint,
  updateComplaintStatus,
  getActionHistory,
} from '../services/actionService.js';
import { sendWhatsAppAlert, getWhatsAppAlertLogs } from '../services/whatsappService.js';
import { seedStore } from '../data/seedStore.js';

const QR_CATEGORIES = [
  { value: 'leaking_tap', label: 'Leaking Tap / Pipe', default_priority: 'high' },
  { value: 'unnecessary_lights', label: 'Lights Left ON', default_priority: 'medium' },
  { value: 'unnecessary_fans', label: 'Fans / AC Left ON', default_priority: 'medium' },
  { value: 'water_wastage', label: 'Water Wastage / Overflow', default_priority: 'high' },
  { value: 'waste_overflow', label: 'Dustbin Overflow', default_priority: 'low' },
  { value: 'other', label: 'Other Sustainability Issue', default_priority: 'medium' },
];

const ROOM_DEPT_MAP = {
  'lab-101': 1,
  'workshop-02': 2,
  'vlsi-lab': 3,
  'cad-hall': 4,
};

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

export function getQrRoomTemplate(req, res) {
  const room = req.params.room;
  const deptId = ROOM_DEPT_MAP[room.toLowerCase()] || null;
  const dept = seedStore.departments.find((d) => d.id === deptId) || null;

  res.json({
    success: true,
    data: {
      room_number: room,
      department_id: dept ? dept.id : null,
      department_name: dept ? dept.name : 'Campus General',
      department_code: dept ? dept.code : 'CAMPUS',
      location: dept ? `${dept.building} - ${room}` : room,
      available_categories: QR_CATEGORIES,
      submit_endpoint: `/api/actions/qr/${encodeURIComponent(room)}`,
    },
  });
}

export async function submitQrComplaint(req, res) {
  try {
    const room = req.params.room;
    const { category = 'other', title, description = '', reported_by = 'QR Quick Reporter', priority } = req.body;
    const catMeta = QR_CATEGORIES.find((c) => c.value === category);
    if (!catMeta) {
      return res.status(400).json({
        success: false,
        message: `Invalid category. Choose from: ${QR_CATEGORIES.map((c) => c.value).join(', ')}`,
      });
    }

    const deptId = ROOM_DEPT_MAP[room.toLowerCase()] || null;
    const dept = seedStore.departments.find((d) => d.id === deptId) || null;
    const location = dept ? `${dept.building} - ${room}` : room;

    const created = await createComplaint({
      title: title || `${catMeta.label} in ${room}`,
      category,
      description,
      department_id: deptId,
      location,
      reported_by,
      reporter_role: 'student',
      priority: priority || catMeta.default_priority,
    });

    req.app.get('io')?.emit('action:new_complaint', created);
    res.status(201).json({ success: true, data: created });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

export async function triggerWhatsAppAlert(req, res) {
  try {
    const {
      title = 'Manual Campus Sustainability Alert',
      message = 'Unusual resource usage detected. Please inspect.',
      location = 'Campus',
      severity = 'HIGH',
      to,
    } = req.body || {};

    const result = await sendWhatsAppAlert({ title, message, location, severity, to });
    res.json({ success: result.status !== 'failed', data: result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

export function listWhatsAppAlerts(_req, res) {
  const logs = getWhatsAppAlertLogs();
  res.json({ success: true, count: logs.length, data: logs });
}
