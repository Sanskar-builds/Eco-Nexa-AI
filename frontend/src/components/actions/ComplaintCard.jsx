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
  'Fans Left ON': { icon: Fan, cls: 'bg-[#EEF9F0] text-[#1B4332]' },
  'Waste Collection': { icon: Trash2, cls: 'bg-[#EEF9F0] text-[#2D6A4F]' },
  'Other Resource Issues': { icon: HelpCircle, cls: 'bg-[#F2F5F3] text-[#4B5D55]' },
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
                      ? 'bg-[#2D6A4F] border-[#1B4332]'
                      : step === 'In Progress'
                      ? 'bg-sky-500 border-sky-600'
                      : 'bg-amber-500 border-amber-600'
                    : 'bg-white border-[#CBD8D1]',
                  isCurrent && 'ring-2 ring-offset-1 ring-[#52B788]/50'
                )}
              />
              <span
                className={cn(
                  'text-[9.5px] leading-none truncate max-w-full',
                  isCurrent ? 'font-bold text-[#12211B]' : reached ? 'text-[#4B5D55] font-medium' : 'text-[#8A9B93]'
                )}
              >
                {step}
              </span>
            </div>
            {i < TIMELINE_STEPS.length - 1 && (
              <div
                className={cn(
                  'h-0.5 flex-1 mx-1 -mt-3 rounded-full',
                  i < currentIdx ? 'bg-[#2D6A4F]' : 'bg-[#DCE4DF]'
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
    <Card className="flex flex-col justify-between gap-3.5 hover:border-[#B7E4C7] transition-colors">
      <div className="space-y-3">
        {/* Top Badges */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone={statusTone(c.status)} dot>{c.status}</Badge>
            <Badge tone={priorityTone(c.priority)} className="capitalize">{c.priority}</Badge>
          </div>
          <span className="text-[11px] font-mono text-[#73857D]">#{c.id}</span>
        </div>

        {/* Title & Category */}
        <div className="flex items-start gap-3">
          <span className={cn('w-9 h-9 rounded-xl flex items-center justify-center shrink-0', catMeta.cls)}>
            <CatIcon className="w-4 h-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h3 className="text-[14.5px] font-bold text-[#12211B] leading-snug">{c.title}</h3>
            <p className="text-[11px] font-semibold text-[#1B4332] mt-0.5">{catLabel}</p>
          </div>
        </div>

        {c.description && (
          <p className="text-xs text-[#54675F] leading-relaxed">{c.description}</p>
        )}

        {/* Image Attachment Thumbnail (if attached locally) */}
        {attachmentUrl && (
          <button
            type="button"
            onClick={() => onPreviewImage?.({ title: c.title, url: attachmentUrl })}
            className="group relative w-full h-28 rounded-xl overflow-hidden border border-[#DCE4DF] bg-[#F5F7F6] block"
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
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#4B5D55]">
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[#73857D] shrink-0" />
              <span className="truncate">{c.location}</span>
            </span>
          </div>

          <div className="rounded-xl bg-[#F6F8F7] border border-[#E3E8E5] px-3 py-2 text-[11px] flex flex-wrap justify-between gap-2">
            <span className="text-[#54675F]">
              By <strong className="text-[#12211B]">{c.reported_by}</strong>
            </span>
            <span className="text-[#54675F]">
              Staff: <strong className="text-[#12211B]">{c.assigned_to || 'Unassigned'}</strong>
            </span>
          </div>
        </div>

        {/* Complaint Status Timeline */}
        <div className="rounded-xl border border-[#EDF1EF] bg-[#FAFBFB] px-3 py-2.5">
          <StatusTimeline status={c.status} />
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center gap-1.5 pt-2.5 border-t border-[#EDF1EF]">
        <button
          type="button"
          onClick={() => onAssign?.(c)}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#D4DDD8] bg-white text-[11.5px] font-semibold text-[#2E4038] hover:bg-[#F5F7F6] transition-colors"
        >
          <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
          Assign
        </button>
        <button
          type="button"
          onClick={() => onUpdateStatus?.(c)}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#B7E4C7] bg-[#EEF9F0] text-[11.5px] font-semibold text-[#1B4332] hover:bg-[#D8F3DC] transition-colors"
        >
          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
          Status
        </button>
        <button
          type="button"
          onClick={() => onOpenHistory?.(c)}
          className="ml-auto inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11.5px] font-semibold text-[#54675F] hover:text-[#1B4332] hover:bg-[#F2F5F3] transition-colors"
        >
          <History className="w-3.5 h-3.5" aria-hidden="true" />
          History
        </button>
      </div>
    </Card>
  );
}
