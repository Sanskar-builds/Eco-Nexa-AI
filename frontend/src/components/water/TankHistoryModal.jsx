import { useMemo } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
} from 'recharts';
import { FlaskConical, Radio } from 'lucide-react';
import { buildTankHistorySeries, getSimulatedTankMeta } from '../../lib/waterTankMeta.js';
import { formatNumber } from '../../lib/format.js';
import { Modal } from '../ui/Modal.jsx';
import { Badge } from '../ui/Badge.jsx';

export function TankHistoryModal({ tank, liveRecords = [], onClose }) {
  const history = useMemo(
    () => (tank ? buildTankHistorySeries(tank, liveRecords) : null),
    [tank, liveRecords]
  );

  const meta = tank ? getSimulatedTankMeta(tank.tank_name) : null;

  return (
    <Modal
      open={Boolean(tank)}
      onClose={onClose}
      title={tank ? `${tank.tank_name} — Tank History & Trend` : ''}
      subtitle={
        tank
          ? `${tank.department_code} · ${meta?.location} · Est. capacity ${formatNumber(meta?.capacityLiters)} L (Simulated)`
          : ''
      }
      size="lg"
    >
      {tank && history && (
        <div className="space-y-4">
          {/* Clear Source Distinction Banner */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Badge tone="emerald" dot>
              <Radio className="w-3 h-3" /> Latest Reading: Live Backend
            </Badge>
            {history.isSimulatedFallback && (
              <Badge tone="amber">
                <FlaskConical className="w-3 h-3" /> Prior 6 days are Simulated (only 1–2 live rows exist)
              </Badge>
            )}
          </div>

          {/* Tank Level Area Chart */}
          <div className="rounded-2xl border border-[#E3E8E5] bg-white p-4">
            <p className="text-xs font-bold text-[#12211B] mb-2.5">
              Water Level Trend (%)
            </p>
            <div className="w-full h-[210px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={history.points}>
                  <defs>
                    <linearGradient id="tankLevelGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0284C7" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#0284C7" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EBF1EE" vertical={false} />
                  <XAxis dataKey="date" tick={{ fill: '#4B5D55', fontSize: 10.5 }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} unit="%" tick={{ fill: '#61736B', fontSize: 10.5 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ borderRadius: 12, border: '1px solid #DCE4DF', fontSize: 12 }}
                    formatter={(val, name) =>
                      name === 'level' ? [`${val}%`, 'Tank Level'] : [`${formatNumber(val)} L`, name]
                    }
                  />
                  <Area
                    type="monotone"
                    dataKey="level"
                    stroke="#0284C7"
                    strokeWidth={2.5}
                    fill="url(#tankLevelGrad)"
                    dot={{ r: 3.5, fill: '#1B4332' }}
                    activeDot={{ r: 5 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Provenance Table */}
          <div className="overflow-x-auto rounded-xl border border-[#E3E8E5]">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-[#F6F8F7] border-b border-[#E3E8E5] text-left text-[10.5px] font-bold uppercase tracking-wider text-[#54675F]">
                  <th className="py-2 px-3">Date / Point</th>
                  <th className="py-2 px-3 text-right">Level</th>
                  <th className="py-2 px-3 text-right">Consumed</th>
                  <th className="py-2 px-3 text-right">Wasted</th>
                  <th className="py-2 px-3 text-center">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFF3F1]">
                {history.points.map((pt, idx) => (
                  <tr key={idx} className={pt.source === 'Live API' ? 'bg-[#EEF9F0]/45' : ''}>
                    <td className="py-2 px-3 font-medium text-[#12211B]">{pt.fullDate}</td>
                    <td className="py-2 px-3 text-right font-bold tabular-nums">{pt.level}%</td>
                    <td className="py-2 px-3 text-right tabular-nums text-[#2E4038]">{formatNumber(pt.consumed)} L</td>
                    <td className="py-2 px-3 text-right tabular-nums text-[#61736B]">{formatNumber(pt.wasted)} L</td>
                    <td className="py-2 px-3 text-center">
                      <Badge tone={pt.source === 'Live API' ? 'emerald' : 'amber'} className="!py-0 !px-1.5 !text-[10px]">
                        {pt.source}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Modal>
  );
}
