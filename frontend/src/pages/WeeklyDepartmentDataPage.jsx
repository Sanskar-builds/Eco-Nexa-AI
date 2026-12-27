import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardEdit,
  Database,
  Droplets,
  Pencil,
  Plus,
  Recycle,
  RotateCcw,
  Save,
  ShieldAlert,
  Trash2,
  Zap,
} from 'lucide-react';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCampus } from '../context/CampusContext.jsx';
import { canEditDepartmentData, getRoleConfig } from '../lib/roles.js';
import { Card } from '../components/ui/Card.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { primaryBtnClass, secondaryBtnClass } from '../components/ui/EmptyState.jsx';
import { DataSourceSwitch } from '../components/DataSourceSwitch.jsx';

function getCurrentWeekRange() {
  const now = new Date();
  const day = now.getDay();
  const diffToMon = day === 0 ? -6 : 1 - day;
  const mon = new Date(now);
  mon.setDate(now.getDate() + diffToMon);
  const sun = new Date(mon);
  sun.setDate(mon.getDate() + 6);
  return {
    week_start: mon.toISOString().slice(0, 10),
    week_end: sun.toISOString().slice(0, 10),
  };
}

function makeEmptyForm(deptId) {
  const { week_start, week_end } = getCurrentWeekRange();
  return {
    department_id: String(deptId || 1),
    week_start,
    week_end,
    working_days: '5',
    estimated_occupancy: '',
    coordinator_contact: '',
    electricity_kwh: '',
    meter_number: '',
    peak_load_kw: '',
    off_hours_usage_kwh: '',
    solar_offset_kwh: '',
    room_readings: [],
    water_consumed_liters: '',
    water_wasted_liters: '0',
    recycled_water_liters: '',
    washroom_taps_checked: '',
    tank_name: '',
    tank_level_percent: '',
    leakage_detected: false,
    waste_wet_kg: '',
    waste_dry_kg: '',
    waste_recyclable_kg: '',
    waste_ewaste_kg: '',
    composted_kg: '',
    bin_fill_percent: '',
    segregation_compliant: true,
    notes: '',
  };
}

export function WeeklyDepartmentDataPage() {
  const { user } = useAuth();
  const {
    departments,
    dataSource,
    setDataSource,
    pushToast,
    refreshDepartmentData,
  } = useCampus();

  const isMainAdmin = user?.role === 'main_admin' || user?.role === 'admin';
  const canEdit = canEditDepartmentData(user?.role);
  const roleCfg = getRoleConfig(user?.role);
  const assignedDeptId = Number(user?.department_id || roleCfg.departmentId || 1);

  const allowedSections = useMemo(() => {
    const r = String(user?.role || '').toLowerCase();
    if (r === 'main_admin' || r === 'admin' || r === 'super_admin' || r === 'staff') {
      return ['electricity', 'water', 'waste'];
    }
    if (r.includes('electric')) return ['electricity'];
    if (r.includes('water')) return ['water'];
    if (r.includes('waste')) return ['waste'];
    return [];
  }, [user?.role]);

  const showElectricity = allowedSections.includes('electricity');
  const showWater = allowedSections.includes('water');
  const showWaste = allowedSections.includes('waste');

  const [form, setForm] = useState(() => makeEmptyForm(assignedDeptId));
  const [editingId, setEditingId] = useState(null);
  const [records, setRecords] = useState([]);
  const [loadingList, setLoadingList] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const [duplicateConflictId, setDuplicateConflictId] = useState(null);

  const assignedDept = useMemo(
    () => departments.find((d) => Number(d.id) === assignedDeptId),
    [departments, assignedDeptId]
  );

  const loadRecords = async () => {
    setLoadingList(true);
    try {
      const res = await api.getDepartmentData({});
      setRecords(res?.data || []);
    } catch (err) {
      setFormError(err.message || 'Failed to load department submissions.');
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    if (!isMainAdmin) {
      setForm((prev) => ({ ...prev, department_id: String(assignedDeptId) }));
    }
    if (user) {
      loadRecords();
    }
  }, [user?.id, user?.role, assignedDeptId, isMainAdmin]);

  function startEdit(rec) {
    setFormError('');
    setFormSuccess('');
    setDuplicateConflictId(null);
    setEditingId(rec.id);
    const ex = rec.extra_details || {};
    setForm({
      department_id: String(rec.department_id),
      week_start: String(rec.week_start).slice(0, 10),
      week_end: String(rec.week_end).slice(0, 10),
      working_days: ex.working_days !== undefined ? String(ex.working_days) : '5',
      estimated_occupancy: ex.estimated_occupancy !== undefined ? String(ex.estimated_occupancy) : '',
      coordinator_contact: ex.coordinator_contact || '',
      electricity_kwh: rec.electricity_kwh !== null && rec.electricity_kwh !== undefined ? String(rec.electricity_kwh) : '',
      meter_number: ex.meter_number || '',
      peak_load_kw: ex.peak_load_kw !== undefined ? String(ex.peak_load_kw) : '',
      off_hours_usage_kwh: ex.off_hours_usage_kwh !== undefined ? String(ex.off_hours_usage_kwh) : '',
      solar_offset_kwh: ex.solar_offset_kwh !== undefined ? String(ex.solar_offset_kwh) : '',
      room_readings: Array.isArray(rec.room_readings)
        ? rec.room_readings.map((r) => ({
            room_number: r.room_number || '',
            kwh_used: String(r.kwh_used ?? ''),
            notes: r.notes || '',
          }))
        : [],
      water_consumed_liters: rec.water_consumed_liters !== null && rec.water_consumed_liters !== undefined ? String(rec.water_consumed_liters) : '',
      water_wasted_liters: String(rec.water_wasted_liters ?? 0),
      recycled_water_liters: ex.recycled_water_liters !== undefined ? String(ex.recycled_water_liters) : '',
      washroom_taps_checked: ex.washroom_taps_checked !== undefined ? String(ex.washroom_taps_checked) : '',
      tank_name: rec.tank_details?.tank_name || '',
      tank_level_percent:
        rec.tank_details?.tank_level_percent !== null && rec.tank_details?.tank_level_percent !== undefined
          ? String(rec.tank_details.tank_level_percent)
          : '',
      leakage_detected: Boolean(rec.tank_details?.leakage_detected),
      waste_wet_kg: rec.waste_wet_kg !== null && rec.waste_wet_kg !== undefined ? String(rec.waste_wet_kg) : '',
      waste_dry_kg: rec.waste_dry_kg !== null && rec.waste_dry_kg !== undefined ? String(rec.waste_dry_kg) : '',
      waste_recyclable_kg: rec.waste_recyclable_kg !== null && rec.waste_recyclable_kg !== undefined ? String(rec.waste_recyclable_kg) : '',
      waste_ewaste_kg: ex.waste_ewaste_kg !== undefined ? String(ex.waste_ewaste_kg) : '',
      composted_kg: ex.composted_kg !== undefined ? String(ex.composted_kg) : '',
      bin_fill_percent: ex.bin_fill_percent !== undefined ? String(ex.bin_fill_percent) : '',
      segregation_compliant: ex.segregation_compliant !== undefined ? Boolean(ex.segregation_compliant) : true,
      notes: rec.notes || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function resetForm() {
    setEditingId(null);
    setDuplicateConflictId(null);
    setFormError('');
    setFormSuccess('');
    setForm(makeEmptyForm(isMainAdmin ? form.department_id : assignedDeptId));
  }

  function addRoomRow() {
    setForm((prev) => ({
      ...prev,
      room_readings: [...prev.room_readings, { room_number: '', kwh_used: '', notes: '' }],
    }));
  }

  function updateRoomRow(idx, key, val) {
    setForm((prev) => ({
      ...prev,
      room_readings: prev.room_readings.map((row, i) => (i === idx ? { ...row, [key]: val } : row)),
    }));
  }

  function removeRoomRow(idx) {
    setForm((prev) => ({
      ...prev,
      room_readings: prev.room_readings.filter((_, i) => i !== idx),
    }));
  }

  function validateClient() {
    if (!form.week_start || !form.week_end) {
      return 'Week start and week end dates are required.';
    }
    if (form.week_start > form.week_end) {
      return 'Week start date cannot be after week end date.';
    }
    const checks = [];
    if (showElectricity) {
      checks.push(['electricity_kwh', 'Electricity weekly kWh']);
    }
    if (showWater) {
      checks.push(['water_consumed_liters', 'Water consumed (L)'], ['water_wasted_liters', 'Water wasted (L)']);
    }
    if (showWaste) {
      checks.push(['waste_wet_kg', 'Wet waste (kg)'], ['waste_dry_kg', 'Dry waste (kg)'], ['waste_recyclable_kg', 'Recyclable waste (kg)']);
    }
    for (const [key, label] of checks) {
      const val = form[key];
      if (val === '' || val === null || val === undefined) {
        return `${label} is required.`;
      }
      const num = Number(val);
      if (!Number.isFinite(num) || num < 0) {
        return `${label} cannot be negative.`;
      }
    }
    if (showElectricity) {
      for (const r of form.room_readings) {
        if (r.room_number.trim() && Number(r.kwh_used) < 0) {
          return `Room ${r.room_number} kWh cannot be negative.`;
        }
      }
    }
    if (showWater && form.tank_level_percent !== '') {
      const lvl = Number(form.tank_level_percent);
      if (!Number.isFinite(lvl) || lvl < 0 || lvl > 100) {
        return 'Tank level percentage must be between 0 and 100.';
      }
    }
    return '';
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');
    setDuplicateConflictId(null);

    const validationErr = validateClient();
    if (validationErr) {
      setFormError(validationErr);
      return;
    }

    const targetDeptId = Number(form.department_id || assignedDeptId);
    const extra_details = {
      working_days: form.working_days !== '' ? Number(form.working_days) : undefined,
      estimated_occupancy: form.estimated_occupancy !== '' ? Number(form.estimated_occupancy) : undefined,
      coordinator_contact: form.coordinator_contact.trim() || undefined,
    };
    if (showElectricity) {
      if (form.meter_number.trim()) extra_details.meter_number = form.meter_number.trim();
      if (form.peak_load_kw !== '') extra_details.peak_load_kw = Number(form.peak_load_kw);
      if (form.off_hours_usage_kwh !== '') extra_details.off_hours_usage_kwh = Number(form.off_hours_usage_kwh);
      if (form.solar_offset_kwh !== '') extra_details.solar_offset_kwh = Number(form.solar_offset_kwh);
    }
    if (showWater) {
      if (form.recycled_water_liters !== '') extra_details.recycled_water_liters = Number(form.recycled_water_liters);
      if (form.washroom_taps_checked !== '') extra_details.washroom_taps_checked = Number(form.washroom_taps_checked);
    }
    if (showWaste) {
      if (form.waste_ewaste_kg !== '') extra_details.waste_ewaste_kg = Number(form.waste_ewaste_kg);
      if (form.composted_kg !== '') extra_details.composted_kg = Number(form.composted_kg);
      if (form.bin_fill_percent !== '') extra_details.bin_fill_percent = Number(form.bin_fill_percent);
      extra_details.segregation_compliant = Boolean(form.segregation_compliant);
    }

    const payload = {
      department_id: targetDeptId,
      week_start: form.week_start,
      week_end: form.week_end,
      extra_details,
      notes: form.notes.trim(),
    };
    if (showElectricity) {
      payload.electricity_kwh = Number(form.electricity_kwh);
      payload.room_readings = form.room_readings
        .filter((r) => r.room_number.trim())
        .map((r) => ({
          room_number: r.room_number.trim(),
          kwh_used: Number(r.kwh_used || 0),
          notes: r.notes.trim(),
        }));
    }
    if (showWater) {
      payload.water_consumed_liters = Number(form.water_consumed_liters);
      payload.water_wasted_liters = Number(form.water_wasted_liters || 0);
      payload.tank_details =
        form.tank_name.trim() || form.tank_level_percent !== '' || form.leakage_detected
          ? {
              tank_name: form.tank_name.trim() || 'Department Tank',
              tank_level_percent: form.tank_level_percent !== '' ? Number(form.tank_level_percent) : null,
              leakage_detected: Boolean(form.leakage_detected),
            }
          : null;
    }
    if (showWaste) {
      payload.waste_wet_kg = Number(form.waste_wet_kg);
      payload.waste_dry_kg = Number(form.waste_dry_kg);
      payload.waste_recyclable_kg = Number(form.waste_recyclable_kg);
    }

    setSubmitting(true);
    try {
      if (editingId) {
        await api.updateDepartmentRecord(editingId, payload);
        setFormSuccess('Weekly department record updated and synced across dashboards.');
        pushToast('Record Updated', 'Weekly department submission saved.', 'success');
      } else {
        await api.createDepartmentRecord(payload);
        setFormSuccess('Weekly department record submitted and saved persistently.');
        pushToast('Submission Saved', 'Weekly department data is now live in Department Mode.', 'success');
      }
      setEditingId(null);
      setForm(makeEmptyForm(targetDeptId));
      setDataSource('department');
      await Promise.all([loadRecords(), refreshDepartmentData()]);
    } catch (err) {
      setFormError(err.message || 'Failed to save weekly department record.');
      if (err.status === 409 && err.data?.existingId) {
        setDuplicateConflictId(err.data.existingId);
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (!canEdit) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[#F8FAFC]">Weekly Department Data</h2>
            <p className="text-xs text-[#94A3B8]">Departmental weekly sustainability reporting</p>
          </div>
          <DataSourceSwitch />
        </div>
        <Card className="p-8 text-center">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-400/30 text-amber-300 flex items-center justify-center mx-auto mb-4">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-[#F8FAFC]">View-Only Account</h3>
          <p className="text-sm text-[#94A3B8] mt-2">
            Student and read-only accounts cannot submit or edit weekly department data. Sign in as a Department Admin or Main Admin to submit readings.
          </p>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header + Global Data Source Switch */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-bold text-[#F8FAFC]">Weekly Department Data</h2>
            <Badge tone={isMainAdmin ? 'emerald' : 'sky'}>
              {isMainAdmin ? 'Main Admin (All Sections & Departments)' : `${roleCfg.shortLabel} Section Only`}
            </Badge>
          </div>
          <p className="text-xs text-[#94A3B8] mt-1">
            Submit or update weekly electricity, water, and waste readings. Saved separately from DummySensor Data.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <DataSourceSwitch />
          {dataSource !== 'department' && (
            <button
              type="button"
              onClick={() => setDataSource('department')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white px-3 py-2 text-xs font-bold transition-colors"
            >
              <Database className="w-3.5 h-3.5" />
              View in Department Mode
            </button>
          )}
        </div>
      </div>

      {/* Form Card */}
      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-[#25253A]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 flex items-center justify-center">
              <ClipboardEdit className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#F8FAFC]">
                {editingId ? `Edit Weekly Submission #${editingId}` : 'New Weekly Department Submission'}
              </h3>
              <p className="text-[11px] text-[#94A3B8]">
                {isMainAdmin
                  ? 'Select target department and week range (All Sections)'
                  : `Select target department and week range (${roleCfg.shortLabel} Section Only)`}
              </p>
            </div>
          </div>
          {editingId && (
            <button type="button" onClick={resetForm} className={secondaryBtnClass}>
              <RotateCcw className="w-3.5 h-3.5" />
              Cancel Edit
            </button>
          )}
        </div>

        {formError && (
          <div className="mb-5 rounded-xl border border-rose-500/35 bg-rose-950/40 px-4 py-3 text-xs text-rose-200 flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              {formError}
            </span>
            {duplicateConflictId && (
              <button
                type="button"
                onClick={() => {
                  const existing = records.find((r) => Number(r.id) === Number(duplicateConflictId));
                  if (existing) startEdit(existing);
                }}
                className="rounded-lg bg-rose-500/20 border border-rose-400/40 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-rose-500/30"
              >
                Load Existing Record to Edit
              </button>
            )}
          </div>
        )}

        {formSuccess && (
          <div className="mb-5 rounded-xl border border-emerald-500/35 bg-emerald-950/40 px-4 py-3 text-xs text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            {formSuccess}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Department + Week Range */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                <Building2 className="w-3.5 h-3.5 inline mr-1 text-emerald-400" />
                Department
              </label>
              <select
                value={form.department_id}
                disabled={Boolean(editingId)}
                onChange={(e) => setForm((p) => ({ ...p, department_id: e.target.value }))}
                className="w-full rounded-xl border border-[#34344A] bg-[#0B0B14] px-3 py-2.5 text-sm text-[#F8FAFC] disabled:opacity-60"
              >
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                <Calendar className="w-3.5 h-3.5 inline mr-1 text-emerald-400" />
                Week Start *
              </label>
              <input
                type="date"
                required
                value={form.week_start}
                onChange={(e) => setForm((p) => ({ ...p, week_start: e.target.value }))}
                className="w-full rounded-xl border border-[#34344A] bg-[#0B0B14] px-3 py-2.5 text-sm text-[#F8FAFC]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                <Calendar className="w-3.5 h-3.5 inline mr-1 text-emerald-400" />
                Week End *
              </label>
              <input
                type="date"
                required
                value={form.week_end}
                onChange={(e) => setForm((p) => ({ ...p, week_end: e.target.value }))}
                className="w-full rounded-xl border border-[#34344A] bg-[#0B0B14] px-3 py-2.5 text-sm text-[#F8FAFC]"
              />
            </div>
          </div>

          {/* General Department Context */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                Working Days (0–7)
              </label>
              <input
                type="number"
                min="0"
                max="7"
                placeholder="e.g. 5"
                value={form.working_days}
                onChange={(e) => setForm((p) => ({ ...p, working_days: e.target.value }))}
                className="w-full rounded-xl border border-[#34344A] bg-[#0B0B14] px-3 py-2.5 text-sm text-[#F8FAFC]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                Estimated Occupancy (Students/Staff)
              </label>
              <input
                type="number"
                min="0"
                placeholder="e.g. 320"
                value={form.estimated_occupancy}
                onChange={(e) => setForm((p) => ({ ...p, estimated_occupancy: e.target.value }))}
                className="w-full rounded-xl border border-[#34344A] bg-[#0B0B14] px-3 py-2.5 text-sm text-[#F8FAFC]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                Coordinator Contact / Ext (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. +91-98xxx / Ext-204"
                value={form.coordinator_contact}
                onChange={(e) => setForm((p) => ({ ...p, coordinator_contact: e.target.value }))}
                className="w-full rounded-xl border border-[#34344A] bg-[#0B0B14] px-3 py-2.5 text-sm text-[#F8FAFC]"
              />
            </div>
          </div>

          {/* Electricity Section */}
          {showElectricity && (
          <div className="rounded-2xl border border-[#25253A] bg-[#0B0B14]/60 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                <Zap className="w-4 h-4" />
                Electricity
              </h4>
              <button
                type="button"
                onClick={addRoomRow}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-400/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/20"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Room Reading (Optional)
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                  Weekly Total (kWh) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  placeholder="e.g. 1850"
                  value={form.electricity_kwh}
                  onChange={(e) => setForm((p) => ({ ...p, electricity_kwh: e.target.value }))}
                  className="w-full rounded-xl border border-[#34344A] bg-[#151525] px-3 py-2.5 text-sm text-[#F8FAFC]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                  Meter ID (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. MTR-CSE-01"
                  value={form.meter_number}
                  onChange={(e) => setForm((p) => ({ ...p, meter_number: e.target.value }))}
                  className="w-full rounded-xl border border-[#34344A] bg-[#151525] px-3 py-2.5 text-sm text-[#F8FAFC]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                  Peak Load (kW)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="e.g. 42.5"
                  value={form.peak_load_kw}
                  onChange={(e) => setForm((p) => ({ ...p, peak_load_kw: e.target.value }))}
                  className="w-full rounded-xl border border-[#34344A] bg-[#151525] px-3 py-2.5 text-sm text-[#F8FAFC]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                  Off-Hours / Weekend (kWh)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="e.g. 110"
                  value={form.off_hours_usage_kwh}
                  onChange={(e) => setForm((p) => ({ ...p, off_hours_usage_kwh: e.target.value }))}
                  className="w-full rounded-xl border border-[#34344A] bg-[#151525] px-3 py-2.5 text-sm text-[#F8FAFC]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                  Solar Offset (kWh)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="e.g. 240"
                  value={form.solar_offset_kwh}
                  onChange={(e) => setForm((p) => ({ ...p, solar_offset_kwh: e.target.value }))}
                  className="w-full rounded-xl border border-[#34344A] bg-[#151525] px-3 py-2.5 text-sm text-[#F8FAFC]"
                />
              </div>
            </div>

            {form.room_readings.length > 0 && (
              <div className="space-y-2 pt-2">
                <p className="text-[11px] text-[#94A3B8] font-medium">Optional Room-wise Readings</p>
                {form.room_readings.map((row, idx) => (
                  <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                    <input
                      type="text"
                      placeholder="Room / Lab (e.g. Lab-101)"
                      value={row.room_number}
                      onChange={(e) => updateRoomRow(idx, 'room_number', e.target.value)}
                      className="sm:col-span-5 rounded-xl border border-[#34344A] bg-[#151525] px-3 py-2 text-xs text-[#F8FAFC]"
                    />
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="kWh"
                      value={row.kwh_used}
                      onChange={(e) => updateRoomRow(idx, 'kwh_used', e.target.value)}
                      className="sm:col-span-3 rounded-xl border border-[#34344A] bg-[#151525] px-3 py-2 text-xs text-[#F8FAFC]"
                    />
                    <input
                      type="text"
                      placeholder="Note (optional)"
                      value={row.notes}
                      onChange={(e) => updateRoomRow(idx, 'notes', e.target.value)}
                      className="sm:col-span-3 rounded-xl border border-[#34344A] bg-[#151525] px-3 py-2 text-xs text-[#F8FAFC]"
                    />
                    <button
                      type="button"
                      onClick={() => removeRoomRow(idx)}
                      aria-label="Remove room reading"
                      className="sm:col-span-1 p-2 rounded-lg text-rose-400 hover:bg-rose-500/15 justify-self-start"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
          )}

          {/* Water Section */}
          {showWater && (
          <div className="rounded-2xl border border-[#25253A] bg-[#0B0B14]/60 p-4 space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
              <Droplets className="w-4 h-4" />
              Water
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                  Consumed (Liters) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  placeholder="e.g. 4200"
                  value={form.water_consumed_liters}
                  onChange={(e) => setForm((p) => ({ ...p, water_consumed_liters: e.target.value }))}
                  className="w-full rounded-xl border border-[#34344A] bg-[#151525] px-3 py-2.5 text-sm text-[#F8FAFC]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                  Wasted (Liters) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  placeholder="e.g. 120"
                  value={form.water_wasted_liters}
                  onChange={(e) => setForm((p) => ({ ...p, water_wasted_liters: e.target.value }))}
                  className="w-full rounded-xl border border-[#34344A] bg-[#151525] px-3 py-2.5 text-sm text-[#F8FAFC]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                  Tank Name (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Tank-A1"
                  value={form.tank_name}
                  onChange={(e) => setForm((p) => ({ ...p, tank_name: e.target.value }))}
                  className="w-full rounded-xl border border-[#34344A] bg-[#151525] px-3 py-2.5 text-sm text-[#F8FAFC]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                  Tank Level % (Optional)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  placeholder="0 - 100"
                  value={form.tank_level_percent}
                  onChange={(e) => setForm((p) => ({ ...p, tank_level_percent: e.target.value }))}
                  className="w-full rounded-xl border border-[#34344A] bg-[#151525] px-3 py-2.5 text-sm text-[#F8FAFC]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                  Recycled / Rainwater Reused (L)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="e.g. 500"
                  value={form.recycled_water_liters}
                  onChange={(e) => setForm((p) => ({ ...p, recycled_water_liters: e.target.value }))}
                  className="w-full rounded-xl border border-[#34344A] bg-[#151525] px-3 py-2.5 text-sm text-[#F8FAFC]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                  Taps / Valves Checked
                </label>
                <input
                  type="number"
                  min="0"
                  placeholder="e.g. 18"
                  value={form.washroom_taps_checked}
                  onChange={(e) => setForm((p) => ({ ...p, washroom_taps_checked: e.target.value }))}
                  className="w-full rounded-xl border border-[#34344A] bg-[#151525] px-3 py-2.5 text-sm text-[#F8FAFC]"
                />
              </div>
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-[#CBD5E1] cursor-pointer">
              <input
                type="checkbox"
                checked={form.leakage_detected}
                onChange={(e) => setForm((p) => ({ ...p, leakage_detected: e.target.checked }))}
                className="rounded border-[#34344A] bg-[#151525]"
              />
              Leakage observed in tank / pipeline this week
            </label>
          </div>
          )}

          {/* Waste Section */}
          {showWaste && (
          <div className="rounded-2xl border border-[#25253A] bg-[#0B0B14]/60 p-4 space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
              <Recycle className="w-4 h-4" />
              Waste
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                  Wet Waste (kg) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  placeholder="e.g. 28"
                  value={form.waste_wet_kg}
                  onChange={(e) => setForm((p) => ({ ...p, waste_wet_kg: e.target.value }))}
                  className="w-full rounded-xl border border-[#34344A] bg-[#151525] px-3 py-2.5 text-sm text-[#F8FAFC]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                  Dry Waste (kg) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  placeholder="e.g. 35"
                  value={form.waste_dry_kg}
                  onChange={(e) => setForm((p) => ({ ...p, waste_dry_kg: e.target.value }))}
                  className="w-full rounded-xl border border-[#34344A] bg-[#151525] px-3 py-2.5 text-sm text-[#F8FAFC]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                  Recyclable Waste (kg) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  placeholder="e.g. 24"
                  value={form.waste_recyclable_kg}
                  onChange={(e) => setForm((p) => ({ ...p, waste_recyclable_kg: e.target.value }))}
                  className="w-full rounded-xl border border-[#34344A] bg-[#151525] px-3 py-2.5 text-sm text-[#F8FAFC]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                  E-Waste (kg, Optional)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="e.g. 2.5"
                  value={form.waste_ewaste_kg}
                  onChange={(e) => setForm((p) => ({ ...p, waste_ewaste_kg: e.target.value }))}
                  className="w-full rounded-xl border border-[#34344A] bg-[#151525] px-3 py-2.5 text-sm text-[#F8FAFC]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                  Composted On-Site (kg, Optional)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="e.g. 15"
                  value={form.composted_kg}
                  onChange={(e) => setForm((p) => ({ ...p, composted_kg: e.target.value }))}
                  className="w-full rounded-xl border border-[#34344A] bg-[#151525] px-3 py-2.5 text-sm text-[#F8FAFC]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                  Avg Bin Fill Level % (Optional)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  placeholder="0 - 100"
                  value={form.bin_fill_percent}
                  onChange={(e) => setForm((p) => ({ ...p, bin_fill_percent: e.target.value }))}
                  className="w-full rounded-xl border border-[#34344A] bg-[#151525] px-3 py-2.5 text-sm text-[#F8FAFC]"
                />
              </div>
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-[#CBD5E1] cursor-pointer">
              <input
                type="checkbox"
                checked={form.segregation_compliant}
                onChange={(e) => setForm((p) => ({ ...p, segregation_compliant: e.target.checked }))}
                className="rounded border-[#34344A] bg-[#151525]"
              />
              Proper wet / dry / recyclable segregation followed this week
            </label>
          </div>
          )}

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
              Notes (Optional)
            </label>
            <textarea
              rows={2}
              placeholder="Any maintenance notes, anomalies, or context for this week..."
              value={form.notes}
              onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
              className="w-full rounded-xl border border-[#34344A] bg-[#0B0B14] px-3 py-2.5 text-sm text-[#F8FAFC]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" disabled={submitting} className={primaryBtnClass}>
              <Save className="w-4 h-4" />
              {submitting ? 'Saving...' : editingId ? 'Update Weekly Record' : 'Submit Weekly Data'}
            </button>
            <button type="button" onClick={resetForm} className={secondaryBtnClass}>
              Reset Form
            </button>
          </div>
        </form>
      </Card>

      {/* Saved Weekly Submissions List */}
      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-sm font-bold text-[#F8FAFC]">
              Submitted Weekly Department Records ({records.length})
            </h3>
            <p className="text-xs text-[#94A3B8]">
              {isMainAdmin
                ? 'Showing all departments’ submitted weekly records'
                : 'Showing only your department’s submitted weekly records'}
            </p>
          </div>
        </div>

        {loadingList ? (
          <p className="text-xs text-[#94A3B8] py-6 text-center">Loading submissions...</p>
        ) : records.length === 0 ? (
          <p className="text-xs text-[#94A3B8] py-6 text-center">
            Abhi koi weekly department record submit nahi hua hai. Upar form se pehla record submit karein.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#25253A] text-[#94A3B8] uppercase text-[10.5px]">
                  <th className="py-2.5 pr-3">Department</th>
                  <th className="py-2.5 pr-3">Week Range</th>
                  <th className="py-2.5 pr-3">Electricity</th>
                  <th className="py-2.5 pr-3">Water (Used / Wasted)</th>
                  <th className="py-2.5 pr-3">Waste (Wet / Dry / Recyc)</th>
                  <th className="py-2.5 pr-3">Extra Details</th>
                  <th className="py-2.5 pr-3">Submitted By</th>
                  <th className="py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#25253A]/70 text-[#E2E8F0]">
                {records.map((rec) => (
                  <tr key={rec.id} className="hover:bg-white/[0.02]">
                    <td className="py-3 pr-3 font-semibold">
                      {rec.department_code} · <span className="text-[#94A3B8] font-normal">{rec.department_name}</span>
                    </td>
                    <td className="py-3 pr-3 tabular-nums">
                      {String(rec.week_start).slice(0, 10)} → {String(rec.week_end).slice(0, 10)}
                    </td>
                    <td className="py-3 pr-3 tabular-nums text-amber-300 font-semibold">
                      {rec.electricity_kwh !== null && rec.electricity_kwh !== undefined ? `${rec.electricity_kwh} kWh` : '—'}
                    </td>
                    <td className="py-3 pr-3 tabular-nums text-sky-300">
                      {rec.water_consumed_liters !== null && rec.water_consumed_liters !== undefined
                        ? `${rec.water_consumed_liters} L / ${rec.water_wasted_liters ?? 0} L`
                        : '—'}
                    </td>
                    <td className="py-3 pr-3 tabular-nums text-emerald-300">
                      {rec.waste_wet_kg !== null && rec.waste_wet_kg !== undefined
                        ? `${rec.waste_wet_kg} / ${rec.waste_dry_kg ?? 0} / ${rec.waste_recyclable_kg ?? 0} kg`
                        : '—'}
                    </td>
                    <td className="py-3 pr-3 text-[11px] text-[#94A3B8]">
                      {(() => {
                        const ex = rec.extra_details || {};
                        const parts = [];
                        if (ex.working_days !== undefined) parts.push(`${ex.working_days}d`);
                        if (ex.estimated_occupancy !== undefined) parts.push(`${ex.estimated_occupancy} ppl`);
                        if (ex.meter_number) parts.push(ex.meter_number);
                        if (ex.peak_load_kw !== undefined) parts.push(`${ex.peak_load_kw} kW peak`);
                        if (ex.solar_offset_kwh !== undefined) parts.push(`${ex.solar_offset_kwh} kWh solar`);
                        if (ex.recycled_water_liters !== undefined) parts.push(`${ex.recycled_water_liters} L reused`);
                        if (ex.waste_ewaste_kg !== undefined) parts.push(`${ex.waste_ewaste_kg} kg e-waste`);
                        if (ex.composted_kg !== undefined) parts.push(`${ex.composted_kg} kg compost`);
                        return parts.length > 0 ? parts.join(' · ') : '—';
                      })()}
                    </td>
                    <td className="py-3 pr-3 text-[#94A3B8]">
                      {rec.submitted_by_name || rec.submitted_by_email || 'Staff'}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => startEdit(rec)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#34344A] bg-[#0B0B14] hover:border-emerald-400/50 px-2.5 py-1 text-[11px] font-semibold text-[#F8FAFC]"
                      >
                        <Pencil className="w-3 h-3" />
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
