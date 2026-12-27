import {
  MapPin,
  UserPlus,
  CheckCircle2,
  History,
  Droplets,
  Lightbulb,
  Fan,
  Trash2,
  HelpCircle,
  Image as ImageIcon,
} from 'lucide-react';
import { labelizeCategory } from '../../lib/format.js';
import { Card } from '../ui/Card.jsx';
import { Badge, statusTone, priorityTone } from '../ui/Badge.jsx';
import { cn } from '../../lib/utils.js';

const CATEGORY_ICON_MAP = {
  'Water Leakage': { icon: Droplets, cls: 'bg-sky-50 text-sky-700' },
  'Lights Left ON': { icon: Lightbulb, cls: 'bg-amber-50 text-amber-700' },
  'Fans Left ON': { icon: Fan, cls: 'bg-[#211A35] text-[#7C3AED]' },
  'Waste Collection': { icon: Trash2, cls: 'bg-[#211A35] text-[#7C3AED]' },
  'Other Resource Issues': { icon: HelpCircle, cls: 'bg-[#1B1B30] text-[#94A3B8]' },
};

const TIMELINE_STEPS = ['Pending', 'In Progress', 'Resolved'];

function StatusTimeline({ status }) {
  const currentIdx = Math.max(0, TIMELINE_STEPS.indexOf(status));
  return (
    <div className="flex items-center gap-1 pt-1" aria-label={`Status timeline: ${status}`}>
      {TIMELINE_STEPS.map((step, i) => {
        const reached = i <= currentIdx;
        const isCurrent = i === currentIdx;
        return (
          <div key={step} className="flex items-center flex-1 min-w-0">
            <div className="flex flex-col items-center gap-1 min-w-0">
              <span
                className={cn(
                  'w-2.5 h-2.5 rounded-full border-2 transition-colors',
                  reached
                    ? step === 'Resolved'
                      ? 'bg-[#7C3AED] border-[#7C3AED]'
                      : step === 'In Progress'
                      ? 'bg-sky-500 border-sky-600'
                      : 'bg-amber-500 border-amber-600'
                    : 'bg-white border-[#47475D]',
                  isCurrent && 'ring-2 ring-offset-1 ring-[#3B82F6]/50'
                )}
              />
              <span
                className={cn(
                  'text-[9.5px] leading-none truncate max-w-full',
                  isCurrent ? 'font-bold text-[#F8FAFC]' : reached ? 'text-[#94A3B8] font-medium' : 'text-[#64748B]'
                )}
              >
                {step}
              </span>
            </div>
            {i < TIMELINE_STEPS.length - 1 && (
              <div
                className={cn(
                  'h-0.5 flex-1 mx-1 -mt-3 rounded-full',
                  i < currentIdx ? 'bg-[#7C3AED]' : 'bg-[#34344A]'
                )}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

export function ComplaintCard({
  complaint: c,
  attachmentUrl = null,
  onAssign,
  onUpdateStatus,
  onOpenHistory,
  onPreviewImage,
}) {
  const catLabel = labelizeCategory(c.category);
  const catMeta = CATEGORY_ICON_MAP[catLabel] || CATEGORY_ICON_MAP['Other Resource Issues'];
  const CatIcon = catMeta.icon;

  return (
    <Card className="flex flex-col justify-between gap-3.5 hover:border-[#A78BFA] transition-colors">
      <div className="space-y-3">
        {/* Top Badges */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone={statusTone(c.status)} dot>{c.status}</Badge>
            <Badge tone={priorityTone(c.priority)} className="capitalize">{c.priority}</Badge>
          </div>
          <span className="text-[11px] font-mono text-[#94A3B8]">#{c.id}</span>
        </div>

        {/* Title & Category */}
        <div className="flex items-start gap-3">
          <span className={cn('w-9 h-9 rounded-xl flex items-center justify-center shrink-0', catMeta.cls)}>
            <CatIcon className="w-4 h-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h3 className="text-[14.5px] font-bold text-[#F8FAFC] leading-snug">{c.title}</h3>
            <p className="text-[11px] font-semibold text-[#7C3AED] mt-0.5">{catLabel}</p>
          </div>
        </div>

        {c.description && (
          <p className="text-xs text-[#94A3B8] leading-relaxed">{c.description}</p>
        )}

        {/* Image Attachment Thumbnail (if attached locally) */}
        {attachmentUrl && (
          <button
            type="button"
            onClick={() => onPreviewImage?.({ title: c.title, url: attachmentUrl })}
            className="group relative w-full h-28 rounded-xl overflow-hidden border border-[#34344A] bg-[#0B0B14] block"
            title="Click to preview attached image"
          >
            <img
              src={attachmentUrl}
              alt={`Attachment for ${c.title}`}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
            <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 rounded-md bg-black/65 px-2 py-0.5 text-[10px] font-semibold text-white">
              <ImageIcon className="w-3 h-3" /> Local Preview
            </span>
          </button>
        )}

        {/* Location & Staff Meta */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#94A3B8]">
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
              <span className="truncate">{c.location}</span>
            </span>
          </div>

          <div className="rounded-xl bg-[#1B1B30] border border-[#29293E] px-3 py-2 text-[11px] flex flex-wrap justify-between gap-2">
            <span className="text-[#94A3B8]">
              By <strong className="text-[#F8FAFC]">{c.reported_by}</strong>
            </span>
            <span className="text-[#94A3B8]">
              Staff: <strong className="text-[#F8FAFC]">{c.assigned_to || 'Unassigned'}</strong>
            </span>
          </div>
        </div>

        {/* Complaint Status Timeline */}
        <div className="rounded-xl border border-[#25253A] bg-[#151525] px-3 py-2.5">
          <StatusTimeline status={c.status} />
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center gap-1.5 pt-2.5 border-t border-[#25253A]">
        <button
          type="button"
          onClick={() => onAssign?.(c)}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#34344A] bg-white text-[11.5px] font-semibold text-[#CBD5E1] hover:bg-[#0B0B14] transition-colors"
        >
          <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
          Assign
        </button>
        <button
          type="button"
          onClick={() => onUpdateStatus?.(c)}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#A78BFA] bg-[#211A35] text-[11.5px] font-semibold text-[#7C3AED] hover:bg-[#2E1F4D] transition-colors"
        >
          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
          Status
        </button>
        <button
          type="button"
          onClick={() => onOpenHistory?.(c)}
          className="ml-auto inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11.5px] font-semibold text-[#94A3B8] hover:text-[#7C3AED] hover:bg-[#1B1B30] transition-colors"
        >
          <History className="w-3.5 h-3.5" aria-hidden="true" />
          History
        </button>
      </div>
    </Card>
  );
}
