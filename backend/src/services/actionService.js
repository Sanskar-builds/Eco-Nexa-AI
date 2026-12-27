import { Complaint } from '../models/Complaint.js';
import { Action } from '../models/Action.js';
import { sendWhatsAppAlert } from './whatsappService.js';

export async function listComplaints(filters) {
  return Complaint.findAll(filters);
}

export async function createComplaint(payload) {
  const complaint = await Complaint.create(payload);
  await Action.logHistory({
    complaint_id: complaint.id,
    previous_status: null,
    new_status: 'Pending',
    assigned_to: null,
    remarks: 'Complaint submitted',
    updated_by: complaint.reported_by,
  });
  return complaint;
}

export async function assignComplaint(id, { assigned_to, updated_by = 'Campus Admin', remarks }) {
  const existing = await Complaint.findById(id);
  if (!existing) return null;

  const updated = await Complaint.updateStatus(id, {
    status: 'In Progress',
    assigned_to,
  });

  await Action.logHistory({
    complaint_id: id,
    previous_status: existing.status,
    new_status: 'In Progress',
    assigned_to,
    remarks: remarks || `Assigned to ${assigned_to}`,
    updated_by,
  });

  return updated;
}

export async function updateComplaintStatus(id, { status, remarks, updated_by = 'Maintenance Team' }) {
  const existing = await Complaint.findById(id);
  if (!existing) return null;

  const updated = await Complaint.updateStatus(id, { status });

  await Action.logHistory({
    complaint_id: id,
    previous_status: existing.status,
    new_status: status,
    assigned_to: existing.assigned_to,
    remarks: remarks || `Status changed to ${status}`,
    updated_by,
  });

  return updated;
}

export async function getActionHistory(complaintId) {
  return Action.findHistoryByComplaint(complaintId);
}

/**
 * Creates an automatic IoT complaint only if no open complaint already exists for that location.
 */
export async function createAutoComplaintIfMissing({
  location,
  title,
  category,
  description,
  department_id = null,
  priority = 'high',
  io = null,
}) {
  const existing = await Complaint.findAll();
  const alreadyOpen = existing.some(
    (c) => c.location === location && c.status !== 'Resolved'
  );
  if (alreadyOpen) return null;

  const created = await createComplaint({
    title,
    category,
    description,
    department_id,
    location,
    reported_by: 'EcoCampus IoT Bot',
    reporter_role: 'admin',
    priority,
  });
  io?.emit('action:new_complaint', created);
  if (process.env.AUTO_WHATSAPP_ALERTS === 'true') {
    sendWhatsAppAlert({
      title,
      message: description || title,
      location,
      severity: priority.toUpperCase(),
    }).catch(() => {});
  }
  return created;
}
