import { useEffect, useState, useMemo } from 'react';
import { GlassActionButton } from '../components/liquid-glass.jsx';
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
  Search,
  LayoutGrid,
  Columns3,
  List,
  Image as ImageIcon,
  X,
} from 'lucide-react';
import { api } from '../lib/api.js';
import { useCampus } from '../context/CampusContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import {
  formatDateTime,
  labelizeCategory,
  ACTION_CATEGORIES,
} from '../lib/format.js';
import { Card } from '../components/ui/Card.jsx';
import { GlassTabBar } from '../components/liquid-glass/glass-tab-bar.jsx';
import { StatCard } from '../components/ui/StatCard.jsx';
import { DataTable } from '../components/ui/DataTable.jsx';
import { Badge, statusTone, priorityTone } from '../components/ui/Badge.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { ComplaintCard } from '../components/actions/ComplaintCard.jsx';
import {
  LoadingState,
  EmptyState,
  FormField,
  inputClass,
  primaryBtnClass,
  secondaryBtnClass,
} from '../components/ui/EmptyState.jsx';

const ROOMS_BY_DEPT_CODE = {
  CSE: ['Lab-101', 'Room-104', 'Block A - 2nd Floor Washroom', 'Server Room'],
  MECH: ['Workshop-02', 'Workshop Gate', 'Thermal Lab', 'Block B Washroom'],
  ECE: ['VLSI-Lab', 'Block C - Seminar Hall 2', 'Comm Lab', 'Block C Washroom'],
  CIVIL: ['CAD-Hall', 'Survey Lab', 'Block D Corridor', 'Block D Washroom'],
  CSIT: ['CSIT-201 (Sec A)', 'CSIT-202 (Sec B)', 'CSIT-203 (Sec C)', 'CSIT-204 (Sec D)', 'CSIT-Lab-01'],
};

const STAFF_PRESETS = [
  'Ramesh (Plumbing Team)',
  'Suresh (Electrical Team)',
  'Green Hygiene Squad',
  'Vikram (HVAC & Fans Tech)',
  'Campus Maintenance Desk',
];

const ATTACHMENTS_KEY = 'econexa_complaint_attachments_v1';

function loadAttachments() {
  try {
    const raw = localStorage.getItem(ATTACHMENTS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveAttachments(map) {
  try {
    localStorage.setItem(ATTACHMENTS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors safely
  }
}

const SECTION_META = [
  { status: 'Pending', label: 'Pending', dotCls: 'bg-amber-500', headerCls: 'border-amber-200 bg-amber-50/70 text-amber-900' },
  { status: 'In Progress', label: 'In Progress', dotCls: 'bg-sky-500', headerCls: 'border-sky-200 bg-sky-50 text-sky-900' },
  { status: 'Resolved', label: 'Resolved', dotCls: 'bg-[#7C3AED]', headerCls: 'border-[#A78BFA] bg-[#211A35] text-[#7C3AED]' },
];

function matchesCategoryFilter(rawCat, filterKey) {
  if (!filterKey) return true;
  return labelizeCategory(rawCat) === ACTION_CATEGORIES[filterKey];
}

export function ActionsPage() {
  const { departments, refreshTick, pushToast, triggerRefresh } = useCampus();
  const { user } = useAuth();

  const [complaints, setComplaints] = useState([]);
  const [allHistory, setAllHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('complaints'); // 'complaints' | 'history'
  const [viewMode, setViewMode] = useState('sections'); // 'sections' | 'cards' | 'table'

  // Filters & search
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [roomFilter, setRoomFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');

  // Local image attachments (previewed on cards & lightbox)
  const [attachments, setAttachments] = useState(loadAttachments);
  const [pendingImageUrl, setPendingImageUrl] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);

  // Create modal
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [formErrors, setFormErrors] = useState({});
  const [newForm, setNewForm] = useState({
    title: '',
    category: 'water_leakage',
    description: '',
    department_id: '1',
    room: 'Lab-101',
    custom_room: '',
    reported_by: user?.name || 'Campus Reporter',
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

  // Per-complaint history modal
  const [historyTarget, setHistoryTarget] = useState(null);
  const [historyRows, setHistoryRows] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      api.getComplaints().catch(() => ({ data: [] })),
      api.getActionHistory().catch(() => ({ data: [] })),
    ])
      .then(([cRes, hRes]) => {
        if (!active) return;
        setComplaints(cRes.data || []);
        setAllHistory(hRes.data || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshTick]);

  const deptList = departments.length
    ? departments
    : [
        { id: 1, code: 'CSE', name: 'Computer Science & Engineering' },
        { id: 2, code: 'MECH', name: 'Mechanical Engineering' },
        { id: 3, code: 'ECE', name: 'Electronics & Communication' },
        { id: 4, code: 'CIVIL', name: 'Civil Engineering' },
      ];

  const selectedDeptObj = deptList.find((d) => String(d.id) === String(newForm.department_id));
  const roomChoices = ROOMS_BY_DEPT_CODE[selectedDeptObj?.code] || [
    'Main Corridor',
    'Classroom-101',
    'Lab-101',
    'Washroom',
  ];

  // Dynamic room filter options from live complaints
  const roomFilterOptions = useMemo(
    () => Array.from(new Set(complaints.map((c) => c.location).filter(Boolean))).sort(),
    [complaints]
  );

  // Filtered + searched complaints
  const filteredComplaints = useMemo(() => {
    const q = search.trim().toLowerCase();
    return complaints.filter((c) => {
      if (statusFilter && c.status !== statusFilter) return false;
      if (priorityFilter && c.priority !== priorityFilter) return false;
      if (deptFilter && String(c.department_id) !== String(deptFilter)) return false;
      if (roomFilter && c.location !== roomFilter) return false;
      if (!matchesCategoryFilter(c.category, categoryFilter)) return false;
      if (q) {
        const hay = `${c.id} ${c.title} ${c.description || ''} ${c.location || ''} ${c.reported_by || ''} ${c.assigned_to || ''} ${labelizeCategory(c.category)}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [complaints, search, statusFilter, priorityFilter, deptFilter, roomFilter, categoryFilter]);

  const counts = useMemo(
    () => ({
      pending: complaints.filter((c) => c.status === 'Pending').length,
      inProgress: complaints.filter((c) => c.status === 'In Progress').length,
      resolved: complaints.filter((c) => c.status === 'Resolved').length,
    }),
    [complaints]
  );

  function resetFilters() {
    setSearch('');
    setStatusFilter('');
    setCategoryFilter('');
    setDeptFilter('');
    setRoomFilter('');
    setPriorityFilter('');
  }

  function handlePickAttachment(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      pushToast('Invalid File', 'Please select an image file (JPG, PNG, WebP).', 'danger');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      pushToast('Image Too Large', 'Keep preview images under 2 MB for local storage.', 'warning');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setPendingImageUrl(String(reader.result));
    reader.readAsDataURL(file);
  }

  async function handleCreate(e) {
    e.preventDefault();
    const errs = {};
    const finalLocation =
      newForm.room === '__custom__' ? newForm.custom_room.trim() : newForm.room;

    if (!newForm.title.trim()) errs.title = 'Complaint title is required.';
    if (!finalLocation) errs.room = 'Please select or enter a room/location.';
    if (!newForm.reported_by.trim()) errs.reported_by = 'Reporter name is required.';

    setFormErrors(errs);
    if (Object.keys(errs).length > 0) return false;

    setCreating(true);
    try {
      const createdRes = await api.createComplaint({
        title: newForm.title.trim(),
        category: newForm.category,
        description: newForm.description.trim(),
        department_id: Number(newForm.department_id),
        location: `${selectedDeptObj?.code || 'Dept'} - ${finalLocation}`,
        reported_by: newForm.reported_by.trim(),
        reporter_role: user?.role || 'admin',
        priority: newForm.priority,
      });
      const newId = createdRes?.data?.id;
      if (newId && pendingImageUrl) {
        setAttachments((prev) => {
          const next = { ...prev, [newId]: pendingImageUrl };
          saveAttachments(next);
          return next;
        });
      }
      pushToast('Complaint Logged', 'Submitted to backend API & Socket.IO feed.', 'success');
      setCreateOpen(false);
      setPendingImageUrl(null);
      setFormErrors({});
      setNewForm({
        title: '',
        category: 'water_leakage',
        description: '',
        department_id: '1',
        room: 'Lab-101',
        custom_room: '',
        reported_by: user?.name || 'Campus Reporter',
        priority: 'medium',
      });
      triggerRefresh();
      return true;
    } catch (err) {
      pushToast('Submit Failed', err.message, 'danger');
      return false;
    } finally {
      setCreating(false);
    }
  }

  async function handleAssign(e) {
    e.preventDefault();
    if (!assignTarget || !assignForm.assigned_to.trim()) return;
    setAssigning(true);
    try {
      await api.assignComplaint(assignTarget.id, {
        assigned_to: assignForm.assigned_to.trim(),
        remarks: assignForm.remarks.trim() || undefined,
        updated_by: user?.name || 'Main Admin',
      });
      pushToast('Staff Assigned', `Assigned to ${assignForm.assigned_to.trim()}.`, 'success');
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
      pushToast('Status Updated', `Complaint #${statusTarget.id} → ${statusForm.status}.`, 'success');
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
      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Pending"
          value={counts.pending}
          icon={Clock}
          tone="amber"
          sublabel="Awaiting maintenance assignment"
          badge={counts.pending > 0 ? 'Action needed' : 'Clear'}
          badgeTone={counts.pending > 0 ? 'warning' : 'success'}
          loading={loading}
        />
        <StatCard
          label="In Progress"
          value={counts.inProgress}
          icon={Wrench}
          tone="sky"
          sublabel="Assigned to campus staff"
          badge="Active"
          badgeTone="info"
          loading={loading}
        />
        <StatCard
          label="Resolved"
          value={counts.resolved}
          icon={CheckCircle2}
          tone="emerald"
          sublabel="Closed with full audit trail"
          badge={`${complaints.length} total`}
          badgeTone="success"
          loading={loading}
        />
      </div>

      {/* Tabs + CTA */}
      <Card padding="p-4">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <GlassTabBar
              ariaLabel="Complaint views"
              value={activeTab}
              onValueChange={setActiveTab}
              tabs={[
                { value: 'complaints', id: 'complaints-tab', panelId: 'complaints-panel', label: `Complaints (${filteredComplaints.length})`, icon: <ClipboardCheck className="size-3.5" /> },
                { value: 'history', id: 'history-tab', panelId: 'history-panel', label: `Complaint History (${allHistory.length})`, icon: <History className="size-3.5" /> },
              ]}
            />

            <div className="flex items-center gap-2">
              {activeTab === 'complaints' && (
                <div className="inline-flex p-0.5 rounded-xl bg-[#1B1B30] border border-[#29293E]">
                  <button
                    type="button"
                    aria-label="Board sections view"
                    aria-pressed={viewMode === 'sections'}
                    onClick={() => setViewMode('sections')}
                    title="Pending / In Progress / Resolved Sections"
                    className={`p-1.5 rounded-lg transition-colors ${viewMode === 'sections' ? 'bg-white text-[#7C3AED] shadow-xs' : 'text-[#94A3B8]'}`}
                  >
                    <Columns3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Card view"
                    aria-pressed={viewMode === 'cards'}
                    onClick={() => setViewMode('cards')}
                    title="Card Grid"
                    className={`p-1.5 rounded-lg transition-colors ${viewMode === 'cards' ? 'bg-white text-[#7C3AED] shadow-xs' : 'text-[#94A3B8]'}`}
                  >
                    <LayoutGrid className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Table view"
                    aria-pressed={viewMode === 'table'}
                    onClick={() => setViewMode('table')}
                    title="Table View"
                    className={`p-1.5 rounded-lg transition-colors ${viewMode === 'table' ? 'bg-white text-[#7C3AED] shadow-xs' : 'text-[#94A3B8]'}`}
                  >
                    <List className="w-4 h-4" />
                  </button>
                </div>
              )}
              <button type="button" onClick={() => setCreateOpen(true)} className={primaryBtnClass}>
                <Plus className="w-4 h-4" />
                Submit Complaint
              </button>
            </div>
          </div>

          {activeTab === 'complaints' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2.5 pt-2 border-t border-[#25253A]">
              {/* Search */}
              <div className="relative sm:col-span-2 lg:col-span-2">
                <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search title, room, reporter, staff..."
                  aria-label="Search complaints"
                  className="w-full rounded-xl border border-[#34344A] bg-[#151525] pl-8 pr-3 py-2 text-xs text-[#F8FAFC] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/35"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter by status"
                className="rounded-xl border border-[#34344A] bg-white px-3 py-2 text-xs font-medium text-[#F8FAFC]"
              >
                <option value="">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Resolved">Resolved</option>
              </select>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Filter by category"
                className="rounded-xl border border-[#34344A] bg-white px-3 py-2 text-xs font-medium text-[#F8FAFC]"
              >
                <option value="">All Categories</option>
                {Object.entries(ACTION_CATEGORIES).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>

              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                aria-label="Filter by department"
                className="rounded-xl border border-[#34344A] bg-white px-3 py-2 text-xs font-medium text-[#F8FAFC]"
              >
                <option value="">All Depts</option>
                {deptList.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.code}
                  </option>
                ))}
              </select>

              <select
                value={roomFilter}
                onChange={(e) => setRoomFilter(e.target.value)}
                aria-label="Filter by room"
                className="rounded-xl border border-[#34344A] bg-white px-3 py-2 text-xs font-medium text-[#F8FAFC]"
              >
                <option value="">All Rooms</option>
                {roomFilterOptions.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>

              <div className="flex gap-2">
                <select
                  value={priorityFilter}
                  onChange={(e) => setPriorityFilter(e.target.value)}
                  aria-label="Filter by priority"
                  className="flex-1 min-w-0 rounded-xl border border-[#34344A] bg-white px-2.5 py-2 text-xs font-medium text-[#F8FAFC]"
                >
                  <option value="">Priority</option>
                  <option value="critical">Critical</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
                <button
                  type="button"
                  onClick={resetFilters}
                  title="Reset filters"
                  className="rounded-xl border border-[#34344A] bg-[#151525] hover:bg-[#211A35] px-2.5 py-2 text-xs font-semibold text-[#CBD5E1] shrink-0"
                >
                  <Filter className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* TAB 1: Complaints List (Cards or Table) */}
      {activeTab === 'complaints' && (
        <section id="complaints-panel" role="tabpanel" aria-labelledby="complaints-tab" tabIndex={0} className="min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-4 focus-visible:ring-offset-[var(--bg-canvas)] rounded-2xl">
        {loading ? (
          <Card><LoadingState label="Loading campus complaints..." /></Card>
        ) : filteredComplaints.length === 0 ? (
          <Card>
            <EmptyState
              icon={ClipboardCheck}
              title="No complaints match your filters"
              description="Try clearing search/filters or submit a new sustainability complaint."
              action={
                <button type="button" onClick={resetFilters} className={secondaryBtnClass}>
                  Reset Filters
                </button>
              }
            />
          </Card>
        ) : viewMode === 'table' ? (
          <DataTable
            title="Complaints Directory"
            subtitle="All reported sustainability actions & assignments"
            icon={ClipboardCheck}
            iconTone="emerald"
            rows={filteredComplaints}
            columns={[
              { key: 'id', header: 'ID', cellClassName: 'font-mono text-xs text-[#94A3B8]', render: (c) => `#${c.id}` },
              {
                key: 'title',
                header: 'Complaint',
                render: (c) => (
                  <>
                    <p className="font-semibold text-[#F8FAFC] text-[13px]">{c.title}</p>
                    <p className="text-[11px] text-[#94A3B8]">{c.location}</p>
                  </>
                ),
              },
              { key: 'category', header: 'Category', cellClassName: 'text-xs font-medium text-[#7C3AED] whitespace-nowrap', render: (c) => labelizeCategory(c.category) },
              { key: 'priority', header: 'Priority', render: (c) => <Badge tone={priorityTone(c.priority)} className="capitalize">{c.priority}</Badge> },
              { key: 'assigned_to', header: 'Assigned Staff', cellClassName: 'text-xs text-[#94A3B8]', render: (c) => c.assigned_to || <span className="italic text-[#64748B]">Unassigned</span> },
              { key: 'status', header: 'Status', render: (c) => <Badge tone={statusTone(c.status)} dot>{c.status}</Badge> },
              {
                key: 'actions',
                header: 'Actions',
                align: 'right',
                render: (c) => (
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setAssignTarget(c);
                        setAssignForm({ assigned_to: c.assigned_to || '', remarks: '' });
                      }}
                      className="px-2 py-1 rounded-lg border border-[#34344A] text-[11px] font-semibold text-[#CBD5E1] hover:bg-[#0B0B14]"
                    >
                      Assign
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setStatusTarget(c);
                        setStatusForm({ status: c.status === 'Pending' ? 'In Progress' : 'Resolved', remarks: '' });
                      }}
                      className="px-2 py-1 rounded-lg border border-[#A78BFA] bg-[#211A35] text-[11px] font-semibold text-[#7C3AED] hover:bg-[#2E1F4D]"
                    >
                      Status
                    </button>
                  </div>
                ),
              },
            ]}
          />
        ) : viewMode === 'sections' ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
            {SECTION_META.map((sec) => {
              const items = filteredComplaints.filter((c) => c.status === sec.status);
              return (
                <div key={sec.status} className="space-y-3 min-w-0">
                  <div className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-2 ${sec.headerCls}`}>
                    <span className="inline-flex items-center gap-2 text-xs font-bold">
                      <span className={`w-2.5 h-2.5 rounded-full ${sec.dotCls}`} />
                      {sec.label}
                    </span>
                    <Badge tone={statusTone(sec.status)}>{items.length}</Badge>
                  </div>
                  {items.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-[#34344A] bg-[#151525] p-6 text-center text-xs text-[#94A3B8]">
                      No {sec.label.toLowerCase()} complaints
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {items.map((c) => (
                        <ComplaintCard
                          key={c.id}
                          complaint={c}
                          attachmentUrl={attachments[c.id] || null}
                          onAssign={(target) => {
                            setAssignTarget(target);
                            setAssignForm({ assigned_to: target.assigned_to || '', remarks: '' });
                          }}
                          onUpdateStatus={(target) => {
                            setStatusTarget(target);
                            setStatusForm({
                              status: target.status === 'Pending' ? 'In Progress' : 'Resolved',
                              remarks: '',
                            });
                          }}
                          onOpenHistory={openHistory}
                          onPreviewImage={setPreviewImage}
                        />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredComplaints.map((c) => (
              <ComplaintCard
                key={c.id}
                complaint={c}
                attachmentUrl={attachments[c.id] || null}
                onAssign={(target) => {
                  setAssignTarget(target);
                  setAssignForm({ assigned_to: target.assigned_to || '', remarks: '' });
                }}
                onUpdateStatus={(target) => {
                  setStatusTarget(target);
                  setStatusForm({
                    status: target.status === 'Pending' ? 'In Progress' : 'Resolved',
                    remarks: '',
                  });
                }}
                onOpenHistory={openHistory}
                onPreviewImage={setPreviewImage}
              />
            ))}
          </div>
        )}
        </section>
      )}

      {/* TAB 2: Complete Complaint History Audit Log */}
      {activeTab === 'history' && (
        <section id="history-panel" role="tabpanel" aria-labelledby="history-tab" tabIndex={0} className="min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-4 focus-visible:ring-offset-[var(--bg-canvas)] rounded-2xl">
        <DataTable
          title="Complaint & Action History Log"
          subtitle="Complete chronological audit trail of submissions, assignments & status updates"
          icon={History}
          iconTone="emerald"
          rows={allHistory}
          loading={loading}
          emptyTitle="No history recorded yet"
          emptyDescription="Action history entries appear automatically as complaints are managed."
          columns={[
            { key: 'complaint_id', header: 'Ticket', cellClassName: 'font-mono text-xs font-semibold text-[#7C3AED]', render: (h) => `#${h.complaint_id}` },
            {
              key: 'transition',
              header: 'Status Change',
              render: (h) => (
                <div className="flex items-center gap-1.5 flex-wrap">
                  {h.previous_status && (
                    <span className="text-[11px] text-[#94A3B8]">{h.previous_status} →</span>
                  )}
                  <Badge tone={statusTone(h.new_status)}>{h.new_status}</Badge>
                </div>
              ),
            },
            { key: 'assigned_to', header: 'Assigned Staff', cellClassName: 'text-xs text-[#94A3B8]', render: (h) => h.assigned_to || '—' },
            { key: 'remarks', header: 'Remarks', cellClassName: 'text-xs text-[#E2E8F0]' },
            { key: 'updated_by', header: 'Updated By', cellClassName: 'text-xs font-semibold text-[#F8FAFC]' },
            { key: 'created_at', header: 'Timestamp', align: 'right', cellClassName: 'text-[11px] text-[#94A3B8] tabular-nums whitespace-nowrap', render: (h) => formatDateTime(h.created_at) },
          ]}
        />
        </section>
      )}

      {/* Submit Complaint Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Submit Sustainability Complaint"
        subtitle="Posts directly to POST /api/actions/complaints and broadcasts live."
      >
        <form onSubmit={handleCreate} noValidate className="space-y-4">
          <FormField label="Complaint Title" required>
            <input
              type="text"
              placeholder="e.g. Lights left ON in empty CSIT-202"
              value={newForm.title}
              onChange={(e) => {
                setNewForm({ ...newForm, title: e.target.value });
                if (formErrors.title) setFormErrors((p) => ({ ...p, title: undefined }));
              }}
              className={inputClass}
              required
            />
            {formErrors.title && <p className="text-[11px] text-rose-600 mt-1">{formErrors.title}</p>}
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Complaint Category" required>
              <select
                value={newForm.category}
                onChange={(e) => setNewForm({ ...newForm, category: e.target.value })}
                className={inputClass}
              >
                {Object.entries(ACTION_CATEGORIES).map(([k, label]) => (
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
                <option value="critical">Critical</option>
              </select>
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Department" required>
              <select
                value={newForm.department_id}
                onChange={(e) => {
                  const deptId = e.target.value;
                  const dept = deptList.find((d) => String(d.id) === deptId);
                  const firstRoom = (ROOMS_BY_DEPT_CODE[dept?.code] || ['Main Corridor'])[0];
                  setNewForm({ ...newForm, department_id: deptId, room: firstRoom, custom_room: '' });
                }}
                className={inputClass}
              >
                {deptList.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.code} — {d.name}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Room / Location" required>
              <select
                value={newForm.room}
                onChange={(e) => setNewForm({ ...newForm, room: e.target.value })}
                className={inputClass}
              >
                {roomChoices.map((room) => (
                  <option key={room} value={room}>
                    {room}
                  </option>
                ))}
                <option value="__custom__">Other (specify below)</option>
              </select>
            </FormField>
          </div>

          {newForm.room === '__custom__' && (
            <FormField label="Specify Room / Zone" required>
              <input
                type="text"
                placeholder="e.g. Canteen Side Gate"
                value={newForm.custom_room}
                onChange={(e) => setNewForm({ ...newForm, custom_room: e.target.value })}
                className={inputClass}
              />
            </FormField>
          )}
          {formErrors.room && <p className="text-[11px] text-rose-600 -mt-2">{formErrors.room}</p>}

          <FormField label="Reported By" required>
            <input
              type="text"
              value={newForm.reported_by}
              onChange={(e) => setNewForm({ ...newForm, reported_by: e.target.value })}
              className={inputClass}
              required
            />
            {formErrors.reported_by && <p className="text-[11px] text-rose-600 mt-1">{formErrors.reported_by}</p>}
          </FormField>

          <FormField label="Complaint Description">
            <textarea
              rows={3}
              placeholder="Describe the resource wastage or issue clearly..."
              value={newForm.description}
              onChange={(e) => setNewForm({ ...newForm, description: e.target.value })}
              className={inputClass}
            />
          </FormField>

          <FormField label="Image Attachment (Optional · Local Preview)">
            <div className="space-y-2">
              <label className="inline-flex items-center gap-2 rounded-xl border border-dashed border-[#A78BFA] bg-[#211A35]/60 hover:bg-[#211A35] px-3.5 py-2 text-xs font-semibold text-[#7C3AED] cursor-pointer transition-colors">
                <ImageIcon className="w-4 h-4" aria-hidden="true" />
                Attach Photo (max 2 MB)
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePickAttachment}
                  className="hidden"
                />
              </label>
              {pendingImageUrl && (
                <div className="relative inline-block rounded-xl overflow-hidden border border-[#34344A]">
                  <img
                    src={pendingImageUrl}
                    alt="Attachment preview"
                    className="h-24 w-40 object-cover block"
                  />
                  <button
                    type="button"
                    onClick={() => setPendingImageUrl(null)}
                    aria-label="Remove attached image"
                    className="absolute top-1 right-1 p-1 rounded-full bg-black/65 text-white hover:bg-rose-600 transition-colors"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
          </FormField>

          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className={secondaryBtnClass}>
              Cancel
            </button>
            <GlassActionButton
              type="button"
              disabled={creating}
              onAction={handleCreate}
              pendingLabel="Submitting"
              successLabel="Complaint submitted"
              errorLabel="Submit failed · Retry"
              sweep={{ from: 'center' }}
              className={primaryBtnClass}
            >Submit Complaint</GlassActionButton>
          </div>
        </form>
      </Modal>

      {/* Image Attachment Lightbox Modal */}
      <Modal
        open={Boolean(previewImage)}
        onClose={() => setPreviewImage(null)}
        title={previewImage?.title || 'Attachment Preview'}
        subtitle="Stored locally as a preview attachment in this browser."
        size="lg"
      >
        {previewImage && (
          <img
            src={previewImage.url}
            alt={previewImage.title}
            className="w-full max-h-[65vh] object-contain rounded-xl border border-[#29293E] bg-[#151525]"
          />
        )}
      </Modal>

      {/* Assign Maintenance Staff Modal */}
      <Modal
        open={Boolean(assignTarget)}
        onClose={() => setAssignTarget(null)}
        title="Assign Maintenance Staff"
        subtitle={assignTarget?.title}
        size="sm"
      >
        <form onSubmit={handleAssign} className="space-y-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#94A3B8] mb-2">
              Quick Staff Teams
            </p>
            <div className="flex flex-wrap gap-1.5">
              {STAFF_PRESETS.map((staff) => (
                <button
                  key={staff}
                  type="button"
                  onClick={() => setAssignForm((p) => ({ ...p, assigned_to: staff }))}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                    assignForm.assigned_to === staff
                      ? 'bg-[#7C3AED] text-white border-[#7C3AED]'
                      : 'bg-[#151525] text-[#E2E8F0] border-[#34344A] hover:bg-[#211A35]'
                  }`}
                >
                  {staff}
                </button>
              ))}
            </div>
          </div>

          <FormField label="Assigned Staff / Team" required>
            <input
              type="text"
              placeholder="Select preset above or type name..."
              value={assignForm.assigned_to}
              onChange={(e) => setAssignForm({ ...assignForm, assigned_to: e.target.value })}
              className={inputClass}
              required
            />
          </FormField>
          <FormField label="Instructions / Remarks">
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
              {assigning ? 'Assigning...' : 'Assign Staff'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Update Status Modal */}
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
              placeholder="What action was completed?"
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

      {/* Per-Complaint History Modal */}
      <Modal
        open={Boolean(historyTarget)}
        onClose={() => setHistoryTarget(null)}
        title="Complaint Audit History"
        subtitle={historyTarget?.title}
      >
        {loadingHistory ? (
          <LoadingState label="Loading history..." />
        ) : historyRows.length === 0 ? (
          <p className="text-sm text-[#94A3B8]">No history entries logged yet.</p>
        ) : (
          <ol className="relative border-l-2 border-[#A78BFA] ml-2 space-y-5 pl-5">
            {historyRows.map((h) => (
              <li key={h.id} className="relative">
                <span className="absolute -left-[27px] top-1 w-3.5 h-3.5 rounded-full bg-[#7C3AED] ring-4 ring-white" />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge tone={statusTone(h.new_status)}>{h.new_status}</Badge>
                    {h.previous_status && (
                      <span className="text-[11px] text-[#94A3B8]">from {h.previous_status}</span>
                    )}
                  </div>
                  <span className="text-[11px] text-[#94A3B8] tabular-nums">
                    {formatDateTime(h.created_at)}
                  </span>
                </div>
                <p className="text-xs text-[#CBD5E1] mt-1.5">{h.remarks}</p>
                <p className="text-[11px] text-[#94A3B8] mt-0.5">
                  By {h.updated_by}
                  {h.assigned_to ? ` · Staff: ${h.assigned_to}` : ''}
                </p>
              </li>
            ))}
          </ol>
        )}
      </Modal>
    </div>
  );
}
