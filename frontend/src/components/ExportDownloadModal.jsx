import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Download, FileSpreadsheet, FileText, LoaderCircle } from 'lucide-react';
import { api } from '../lib/api.js';
import { canAccessRoute } from '../lib/roles.js';
import { Modal } from './ui/Modal.jsx';
import { GlassDateReelField, toLocalDateString } from './liquid-glass.jsx';
import { inputClass, primaryBtnClass, secondaryBtnClass } from './ui/EmptyState.jsx';
import { buildExportRows, createCsv, createExcelXml, createSummaryPdf, downloadBlob, exportResourcesFor } from '../lib/exports.js';

const RESOURCE_OPTIONS = [
  { label: 'Electricity', route: '/electricity' },
  { label: 'Water', route: '/water' },
  { label: 'Waste', route: '/waste' },
];

function todayInputDate() {
  return toLocalDateString(new Date());
}

function offsetDate(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return toLocalDateString(date);
}

function firstOfMonthDate() {
  const date = new Date();
  return toLocalDateString(new Date(date.getFullYear(), date.getMonth(), 1));
}

function defaultStartDate() {
  return offsetDate(-29);
}

function cleanFilename(value) {
  return String(value).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export function ExportDownloadModal({ open, onClose, departments = [], user }) {
  const availableResources = useMemo(
    () => RESOURCE_OPTIONS.filter((resource) => canAccessRoute(user?.role, resource.route)),
    [user?.role]
  );
  const [resource, setResource] = useState('Electricity');
  const [departmentId, setDepartmentId] = useState('');
  const [startDate, setStartDate] = useState(defaultStartDate);
  const [endDate, setEndDate] = useState(todayInputDate);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [complete, setComplete] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (resource !== 'All resources' && !availableResources.some((item) => item.label === resource)) {
      setResource(availableResources[0]?.label || 'Electricity');
    }
  }, [availableResources, resource]);

  useEffect(() => {
    if (!open) return;
    setError('');
    setStatus('');
    setProgress(0);
    setComplete(false);
  }, [open]);

  const selectedDepartment = departments.find((item) => String(item.id) === String(departmentId));
  const departmentLabel = selectedDepartment?.code || selectedDepartment?.name || 'All departments';

  async function handleExport(format) {
    if (!startDate || !endDate || startDate > endDate) {
      setError('Choose a valid date range. The start date must be on or before the end date.');
      return;
    }
    setBusy(true);
    setError('');
    setComplete(false);
    setProgress(12);
    setStatus('Fetching resource records…');
    try {
      await new Promise((resolve) => window.setTimeout(resolve, 30));
      const selectedResources = exportResourcesFor(resource).filter((name) =>
        availableResources.some((item) => item.label === name)
      );
      const resourceReads = await Promise.all(selectedResources.map(async (name) => {
        const response = name === 'Electricity'
          ? await api.getElectricity({ department_id: departmentId })
          : name === 'Water'
          ? await api.getWater({ department_id: departmentId })
          : await api.getWaste({ department_id: departmentId });
        return [name, response?.data || []];
      }));
      const records = Object.fromEntries(resourceReads);
      setProgress(62);
      setStatus('Applying selected filters and preparing the file…');
      await new Promise((resolve) => window.setTimeout(resolve, 20));
      const rows = buildExportRows({ resource, records, departments, departmentId, startDate, endDate });
      if (!rows.length) {
        setError('No records match this date range and department. Try a wider date range or another department.');
        setStatus('');
        setProgress(0);
        return;
      }

      const dateRange = `${startDate} to ${endDate}`;
      const title = `Eco-Nexa AI ${resource} Report`;
      const generatedAt = new Date().toLocaleString();
      const filename = `econexa-${cleanFilename(resource)}-${startDate}-${endDate}`;
      let blob;
      let extension;
      if (format === 'pdf') {
        blob = createSummaryPdf({
          title,
          generated: generatedAt,
          dateRange,
          department: departmentLabel,
          rows,
          resource,
        });
        extension = 'pdf';
      } else if (format === 'excel') {
        blob = createExcelXml(rows.map((row) => ({ Report: title, Generated: generatedAt, ...row })), `${resource} Report`);
        extension = 'xls';
      } else {
        blob = new Blob([createCsv(rows.map((row) => ({ Report: title, Generated: generatedAt, ...row })))], { type: 'text/csv;charset=utf-8' });
        extension = 'csv';
      }

      setProgress(88);
      setStatus('Starting download…');
      downloadBlob(blob, `${filename}.${extension}`);
      setProgress(100);
      setStatus(`${rows.length.toLocaleString()} filtered rows exported. Personal and complaint details were excluded.`);
      setComplete(true);
    } catch (exportError) {
      setStatus('');
      setProgress(0);
      setError(exportError?.message || 'The export could not be prepared. Check the API connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Export & Download"
      subtitle="Choose a report scope and download filtered resource data."
      size="lg"
    >
      <div className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block text-xs font-semibold text-[#E2E8F0]">
            Resource category
            <select value={resource} onChange={(event) => setResource(event.target.value)} className={`${inputClass} mt-1.5`} disabled={busy}>
              {availableResources.length > 1 && <option value="All resources">All available resources</option>}
              {availableResources.map((item) => <option key={item.label} value={item.label}>{item.label}</option>)}
            </select>
          </label>
          <label className="block text-xs font-semibold text-[#E2E8F0]">
            Department
            <select value={departmentId} onChange={(event) => setDepartmentId(event.target.value)} className={`${inputClass} mt-1.5`} disabled={busy}>
              <option value="">All departments</option>
              {departments.map((item) => <option key={item.id} value={item.id}>{item.code} — {item.name}</option>)}
            </select>
          </label>
          <div className="block text-xs font-semibold text-[#E2E8F0]">
            <span className="block mb-1.5">From date</span>
            <GlassDateReelField
              label="From date"
              mode="date"
              value={startDate}
              max={endDate}
              disabled={busy}
              onChange={(val) => setStartDate(val)}
              presets={[
                { label: '7 days ago', value: offsetDate(-6), variant: 'orange' },
                { label: '30 days ago', value: offsetDate(-29), variant: 'liquid' },
                { label: '1st of month', value: firstOfMonthDate(), variant: 'purple' },
              ]}
            />
          </div>
          <div className="block text-xs font-semibold text-[#E2E8F0]">
            <span className="block mb-1.5">To date</span>
            <GlassDateReelField
              label="To date"
              mode="date"
              align="right"
              value={endDate}
              min={startDate}
              max={todayInputDate()}
              disabled={busy}
              onChange={(val) => setEndDate(val)}
              presets={[
                { label: 'Today', value: todayInputDate(), variant: 'orange' },
                { label: 'Yesterday', value: offsetDate(-1), variant: 'liquid' },
                { label: '7 days ago', value: offsetDate(-6), variant: 'purple' },
              ]}
            />
          </div>
        </div>

        <div className="rounded-xl border border-[#34344A] bg-[#151525] p-3.5">
          <p className="text-xs font-semibold text-[#7C3AED]">Report includes</p>
          <p className="mt-1 text-[11px] leading-relaxed text-[#94A3B8]">
            A dated, department-filtered resource table. PDF includes a title, generation date, totals, and department chart when a single resource is selected. Names, emails, complaint text, and record IDs are excluded.
          </p>
        </div>

        {(busy || complete) && (
          <div className="space-y-2" role="status" aria-live="polite">
            <div className="flex items-center justify-between gap-3 text-xs text-[#94A3B8]">
              <span className="inline-flex items-center gap-1.5">
                {busy ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <CheckCircle2 className="h-3.5 w-3.5 text-[#7C3AED]" aria-hidden="true" />}
                {status}
              </span>
              <span className="tabular-nums">{progress}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-[#25253A]">
              <div className="h-full rounded-full bg-[#7C3AED] transition-[width] duration-300" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800" role="alert">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex flex-wrap justify-end gap-2 border-t border-[#25253A] pt-4">
          <a
            href="/api/ai/report/full?format=html&autoprint=1"
            target="_blank"
            rel="noreferrer"
            className={primaryBtnClass}
          >
            <FileText className="h-4 w-4" aria-hidden="true" /> 11-Section Corporate Report (PDF)
          </a>
          <button type="button" onClick={() => handleExport('csv')} disabled={busy} className={secondaryBtnClass}>
            <FileText className="h-4 w-4" aria-hidden="true" /> Download CSV
          </button>
          <button type="button" onClick={() => handleExport('excel')} disabled={busy} className={secondaryBtnClass}>
            <FileSpreadsheet className="h-4 w-4" aria-hidden="true" /> Excel
          </button>
          <button type="button" onClick={() => handleExport('pdf')} disabled={busy} className={secondaryBtnClass}>
            <Download className="h-4 w-4" aria-hidden="true" /> Table PDF
          </button>
        </div>
      </div>
    </Modal>
  );
}
