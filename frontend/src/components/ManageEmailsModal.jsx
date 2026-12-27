import { useEffect, useState } from 'react';
import { UserPlus, X, ShieldCheck } from 'lucide-react';
import { api } from '../lib/api.js';
import { useCampus } from '../context/CampusContext.jsx';

const SECTION_ROLES = [
  { value: 'main_admin', label: 'Main Admin (/)' },
  { value: 'electricity_admin', label: 'Electricity Section (/electricity)' },
  { value: 'water_admin', label: 'Water Section (/water)' },
  { value: 'waste_admin', label: 'Waste Section (/waste)' },
  { value: 'student', label: 'Student' },
];

export function ManageEmailsModal({ open, onClose }) {
  const { pushToast } = useCampus();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', role: 'electricity_admin' });

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    api
      .getUsers()
      .then((res) => setUsers(res.data || []))
      .catch((err) => pushToast('Load Failed', err.message, 'danger'))
      .finally(() => setLoading(false));
  }, [open, pushToast]);

  if (!open) return null;

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.saveUserAccess(form);
      pushToast('Email Access Saved', `${res.data.email} assigned to ${res.data.role}`, 'success');
      setForm({ name: '', email: '', role: 'electricity_admin' });
      const listRes = await api.getUsers();
      setUsers(listRes.data || []);
    } catch (err) {
      pushToast('Save Failed', err.message, 'danger');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-[#29293E] bg-[#131320] p-6 text-white shadow-2xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#211A35] border border-[#A78BFA]/40 text-[#C4B5FD]">
              <ShieldCheck className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-white">Manage Campus Email Access</h3>
              <p className="text-[11px] text-[#94A3B8]">Assign emails to sections for Google Sign-In</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-white/10 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-3 rounded-xl border border-[#29293E] bg-[#1A1A2B] p-4">
          <p className="text-xs font-bold text-[#E9D5FF] flex items-center gap-1.5">
            <UserPlus className="w-3.5 h-3.5" /> Add / Update Email ID
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              required
              placeholder="Full Name (e.g. Amit Verma)"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="rounded-xl border border-[#34344A] bg-[#12121E] px-3 py-2 text-xs text-white placeholder-[#64748B] focus:border-[#A78BFA] focus:outline-none"
            />
            <input
              type="email"
              required
              placeholder="Email (e.g. amit@gmail.com)"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="rounded-xl border border-[#34344A] bg-[#12121E] px-3 py-2 text-xs text-white placeholder-[#64748B] focus:border-[#A78BFA] focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              className="flex-1 rounded-xl border border-[#34344A] bg-[#12121E] px-3 py-2 text-xs text-white focus:border-[#A78BFA] focus:outline-none"
            >
              {SECTION_ROLES.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] px-4 py-2 text-xs font-bold text-white transition-colors disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Email'}
            </button>
          </div>
        </form>

        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
            Registered Emails ({users.length})
          </p>
          <div className="max-h-52 overflow-y-auto space-y-1.5 pr-1">
            {loading ? (
              <p className="text-xs text-[#94A3B8] py-3 text-center">Loading users...</p>
            ) : (
              users.map((u) => (
                <div
                  key={u.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#29293E] bg-[#171726] px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white truncate">{u.name}</p>
                    <p className="text-[11px] text-[#94A3B8] truncate">{u.email}</p>
                  </div>
                  <span className="shrink-0 rounded-full border border-[#A78BFA]/35 bg-[#211A35] px-2.5 py-0.5 text-[10px] font-semibold text-[#C4B5FD]">
                    {u.role}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
