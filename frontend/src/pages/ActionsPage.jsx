import { useEffect, useState, useMemo } from 'react';
import {
  ClipboardCheck,
  Plus,
  UserPlus,
  History,
  MapPin,
  Filter,
  CheckCircle2,
  Clock,
  Wrench,
} from 'lucide-react';
import { api } from '../lib/api.js';
import { useCampus } from '../context/CampusContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatDateTime, labelizeCategory, CATEGORY_LABELS } from '../lib/format.js';
import { Card } from '../components/ui/Card.jsx';
import { StatCard } from '../components/ui/StatCard.jsx';
import { Badge, statusTone, priorityTone } from '../components/ui/Badge.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import {
  LoadingState,
  EmptyState,
  FormField,
  inputClass,
  primaryBtnClass,
  secondaryBtnClass,
} from '../components/ui/EmptyState.jsx';

export function ActionsPage() {
  const { departments, refreshTick, pushToast, triggerRefresh } = useCampus();
  const { user } = useAuth();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  // Create modal
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newForm, setNewForm] = useState({
    title: '',
    category: 'leaking_tap',
    description: '',
    department_id: '1',
    location: '',
    reported_by: user?.name || 'Student Reporter',
    priority: 'medium',
  });

  // Assign modal
  const [assignTarget, setAssignTarget] = useState(null);
  const [assignForm, setAssignForm] = useState({ assigned_to: '', remarks: '' });
  const [assigning, setAssigning] = useState(false);

  // Status modal
  const [statusTarget, setStatusTarget] = useState(null);
  const [statusForm, setStatusForm] = useState({ status: 'In Progress', remarks: '' });
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // History modal
  const [historyTarget, setHistoryTarget] = useState(null);
  const [historyRows, setHistoryRows] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getComplaints({ status: statusFilter, category: categoryFilter })
      .then((res) => {
        if (active) setComplaints(res.data || []);
      })
      .catch((err) => {
        if (active) pushToast('Load Failed', err.message, 'danger');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [statusFilter, categoryFilter, refreshTick]);

  const counts = useMemo(() => {
    return {
      pending: complaints.filter((c) => c.status === 'Pending').length,
      inProgress: complaints.filter((c) => c.status === 'In Progress').length,
      resolved: complaints.filter((c) => c.status === 'Resolved').length,
    };
  }, [complaints]);

  async function handleCreate(e) {
    e.preventDefault();
    setCreating(true);
    try {
      await api.createComplaint({
        ...newForm,
        department_id: Number(newForm.department_id),
        reporter_role: user?.role || 'student',
      });
      setCreateOpen(false);
      setNewForm({
        title: '',
        category: 'leaking_tap',
        description: '',
        department_id: '1',
        location: '',
        reported_by: user?.name || 'Student Reporter',
        priority: 'medium',
      });
      triggerRefresh();
    } catch (err) {
      pushToast('Submit Failed', err.message, 'danger');
    } finally {
      setCreating(false);
    }
  }

  async function handleAssign(e) {
    e.preventDefault();
    if (!assignTarget) return;
    setAssigning(true);
    try {
      await api.assignComplaint(assignTarget.id, {
        assigned_to: assignForm.assigned_to.trim(),
        remarks: assignForm.remarks.trim() || undefined,
        updated_by: user?.name || 'Campus Admin',
      });
      setAssignTarget(null);
      setAssignForm({ assigned_to: '', remarks: '' });
      triggerRefresh();
    } catch (err) {
      pushToast('Assign Failed', err.message, 'danger');
    } finally {
      setAssigning(false);
    }
  }

  async function handleStatusUpdate(e) {
    e.preventDefault();
    if (!statusTarget) return;
    setUpdatingStatus(true);
    try {
      await api.updateComplaintStatus(statusTarget.id, {
        status: statusForm.status,
        remarks: statusForm.remarks.trim() || undefined,
        updated_by: user?.name || 'Maintenance Team',
      });
      setStatusTarget(null);
      setStatusForm({ status: 'Resolved', remarks: '' });
      triggerRefresh();
    } catch (err) {
      pushToast('Status Update Failed', err.message, 'danger');
    } finally {
      setUpdatingStatus(false);
    }
  }

  function openHistory(complaint) {
    setHistoryTarget(complaint);
    setLoadingHistory(true);
    api
      .getActionHistory(complaint.id)
      .then((res) => setHistoryRows(res.data || []))
      .catch((err) => pushToast('History Error', err.message, 'danger'))
      .finally(() => setLoadingHistory(false));
  }

  return (
    <div className="space-y-6">
      {/* Status KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Pending Review"
          value={counts.pending}
          icon={Clock}
          tone="amber"
          sublabel="Awaiting team assignment"
        />
        <StatCard
          label="In Progress"
          value={counts.inProgress}
          icon={Wrench}
          tone="sky"
          sublabel="Actively being resolved"
        />
        <StatCard
          label="Resolved"
          value={counts.resolved}
          icon={CheckCircle2}
          tone="emerald"
          sublabel="Closed with audit trail"
        />
      </div>

      {/* Filters & CTA */}
      <Card padding="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5B7469] mr-1">
              <Filter className="w-3.5 h-3.5" /> Filters
            </span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-[#D4E0DA] bg-white px-3 py-1.5 text-xs font-medium text-[#0F241C]"
            >
              <option value="">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Resolved">Resolved</option>
            </select>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-xl border border-[#D4E0DA] bg-white px-3 py-1.5 text-xs font-medium text-[#0F241C]"
            >
              <option value="">All Categories</option>
              {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <button type="button" onClick={() => setCreateOpen(true)} className={primaryBtnClass}>
            <Plus className="w-4 h-4" />
            Report Issue
          </button>
        </div>
      </Card>

      {/* Complaints List */}
      {loading ? (
        <Card><LoadingState label="Loading campus complaints..." /></Card>
      ) : complaints.length === 0 ? (
        <Card>
          <EmptyState
            icon={ClipboardCheck}
            title="No complaints match these filters"
            description="Great news — or clear your filters to inspect all issues."
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {complaints.map((c) => (
            <Card key={c.id} className="flex flex-col justify-between gap-4 hover:border-[#C7D9CF] transition-colors">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <div className="flex items-center gap-2">
                    <Badge tone={statusTone(c.status)} dot>
                      {c.status}
                    </Badge>
                    <Badge tone={priorityTone(c.priority)} className="capitalize">
                      {c.priority}
                    </Badge>
                  </div>
                  <span className="text-[11px] font-mono text-[#7A9186]">#{c.id}</span>
                </div>

                <h3 className="text-[15px] font-bold text-[#0F241C] leading-snug">{c.title}</h3>
                {c.description && (
                  <p className="text-xs text-[#5B7469] mt-1.5 leading-relaxed">{c.description}</p>
                )}

                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-[#4A6358]">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#7A9186]" />
                    {c.location}
                  </span>
                  <span className="font-medium text-emerald-700">
                    {labelizeCategory(c.category)}
                  </span>
                </div>

                <div className="mt-3 rounded-xl bg-[#F6FAF8] border border-[#E7EFEA] px-3 py-2 text-[11.5px] flex flex-wrap justify-between gap-2">
                  <span className="text-[#5B7469]">
                    Reported by <strong className="text-[#0F241C]">{c.reported_by}</strong>
                  </span>
                  <span className="text-[#5B7469]">
                    Assigned:{' '}
                    <strong className="text-[#0F241C]">{c.assigned_to || 'Unassigned'}</strong>
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#F0F5F2]">
                <button
                  type="button"
                  onClick={() => {
                    setAssignTarget(c);
                    setAssignForm({ assigned_to: c.assigned_to || '', remarks: '' });
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D4E0DA] bg-white text-xs font-semibold text-[#2E483E] hover:bg-[#F4F7F5] transition-colors"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  Assign
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStatusTarget(c);
                    setStatusForm({
                      status: c.status === 'Pending' ? 'In Progress' : 'Resolved',
                      remarks: '',
                    });
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 transition-colors"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Update Status
                </button>
                <button
                  type="button"
                  onClick={() => openHistory(c)}
                  className="ml-auto inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#5B7469] hover:text-[#0F241C] hover:bg-[#F1F5F3] transition-colors"
                >
                  <History className="w-3.5 h-3.5" />
                  History
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Report Issue Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Report Sustainability Issue"
        subtitle="Students & staff can log leaks, wasted electricity, or overflowing bins."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <FormField label="Issue Title" required>
            <input
              type="text"
              placeholder="e.g. Water cooler dripping in Block A lobby"
              value={newForm.title}
              onChange={(e) => setNewForm({ ...newForm, title: e.target.value })}
              className={inputClass}
              required
            />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Category" required>
              <select
                value={newForm.category}
                onChange={(e) => setNewForm({ ...newForm, category: e.target.value })}
                className={inputClass}
              >
                {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Priority" required>
              <select
                value={newForm.priority}
                onChange={(e) => setNewForm({ ...newForm, priority: e.target.value })}
                className={inputClass}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Department">
              <select
                value={newForm.department_id}
                onChange={(e) => setNewForm({ ...newForm, department_id: e.target.value })}
                className={inputClass}
              >
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.code} — {d.name}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Exact Location" required>
              <input
                type="text"
                placeholder="e.g. Block A - Ground Floor"
                value={newForm.location}
                onChange={(e) => setNewForm({ ...newForm, location: e.target.value })}
                className={inputClass}
                required
              />
            </FormField>
          </div>

          <FormField label="Reported By" required>
            <input
              type="text"
              value={newForm.reported_by}
              onChange={(e) => setNewForm({ ...newForm, reported_by: e.target.value })}
              className={inputClass}
              required
            />
          </FormField>

          <FormField label="Description">
            <textarea
              rows={3}
              placeholder="Briefly describe the issue..."
              value={newForm.description}
              onChange={(e) => setNewForm({ ...newForm, description: e.target.value })}
              className={inputClass}
            />
          </FormField>

          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className={secondaryBtnClass}>
              Cancel
            </button>
            <button type="submit" disabled={creating} className={primaryBtnClass}>
              {creating ? 'Submitting...' : 'Submit Report'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Assign Modal */}
      <Modal
        open={Boolean(assignTarget)}
        onClose={() => setAssignTarget(null)}
        title="Assign Maintenance Team"
        subtitle={assignTarget?.title}
        size="sm"
      >
        <form onSubmit={handleAssign} className="space-y-4">
          <FormField label="Assign To" required>
            <input
              type="text"
              placeholder="e.g. Ramesh (Plumbing Team)"
              value={assignForm.assigned_to}
              onChange={(e) => setAssignForm({ ...assignForm, assigned_to: e.target.value })}
              className={inputClass}
              required
            />
          </FormField>
          <FormField label="Remarks">
            <input
              type="text"
              placeholder="Optional instructions..."
              value={assignForm.remarks}
              onChange={(e) => setAssignForm({ ...assignForm, remarks: e.target.value })}
              className={inputClass}
            />
          </FormField>
          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setAssignTarget(null)} className={secondaryBtnClass}>
              Cancel
            </button>
            <button type="submit" disabled={assigning} className={primaryBtnClass}>
              {assigning ? 'Assigning...' : 'Assign Team'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Status Modal */}
      <Modal
        open={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        title="Update Complaint Status"
        subtitle={statusTarget?.title}
        size="sm"
      >
        <form onSubmit={handleStatusUpdate} className="space-y-4">
          <FormField label="New Status" required>
            <select
              value={statusForm.status}
              onChange={(e) => setStatusForm({ ...statusForm, status: e.target.value })}
              className={inputClass}
            >
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Resolved">Resolved</option>
            </select>
          </FormField>
          <FormField label="Resolution Remarks">
            <textarea
              rows={2}
              placeholder="What action was taken?"
              value={statusForm.remarks}
              onChange={(e) => setStatusForm({ ...statusForm, remarks: e.target.value })}
              className={inputClass}
            />
          </FormField>
          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setStatusTarget(null)} className={secondaryBtnClass}>
              Cancel
            </button>
            <button type="submit" disabled={updatingStatus} className={primaryBtnClass}>
              {updatingStatus ? 'Updating...' : 'Save Status'}
            </button>
          </div>
        </form>
      </Modal>

      {/* History Modal */}
      <Modal
        open={Boolean(historyTarget)}
        onClose={() => setHistoryTarget(null)}
        title="Resolution Audit History"
        subtitle={historyTarget?.title}
      >
        {loadingHistory ? (
          <LoadingState label="Loading history..." />
        ) : historyRows.length === 0 ? (
          <p className="text-sm text-[#647D72]">No history entries logged yet.</p>
        ) : (
          <ol className="relative border-l-2 border-emerald-200 ml-2 space-y-5 pl-5">
            {historyRows.map((h) => (
              <li key={h.id} className="relative">
                <span className="absolute -left-[27px] top-1 w-3.5 h-3.5 rounded-full bg-emerald-600 ring-4 ring-white" />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge tone={statusTone(h.new_status)}>{h.new_status}</Badge>
                    {h.previous_status && (
                      <span className="text-[11px] text-[#7A9186]">from {h.previous_status}</span>
                    )}
                  </div>
                  <span className="text-[11px] text-[#7A9186] tabular-nums">
                    {formatDateTime(h.created_at)}
                  </span>
                </div>
                <p className="text-xs text-[#2E483E] mt-1.5">{h.remarks}</p>
                <p className="text-[11px] text-[#7A9186] mt-0.5">
                  By {h.updated_by}
                  {h.assigned_to ? ` · Assigned: ${h.assigned_to}` : ''}
                </p>
              </li>
            ))}
          </ol>
        )}
      </Modal>
    </div>
  );
}
