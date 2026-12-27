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
          <div className="rounded-2xl border border-[#29293E] bg-white p-4">
            <p className="text-xs font-bold text-[#F8FAFC] mb-2.5">
              Water Level Trend (%)
            </p>
            <div className="w-full h-[210px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={history.points}>
                  <defs>
                    <linearGradient id="tankLevelGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#29293E" vertical={false} />
                  <XAxis dataKey="date" tick={{ fill: '#94A3B8', fontSize: 10.5 }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} unit="%" tick={{ fill: '#94A3B8', fontSize: 10.5 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ borderRadius: 12, border: '1px solid #34344A', fontSize: 12 }}
                    formatter={(val, name) =>
                      name === 'level' ? [`${val}%`, 'Tank Level'] : [`${formatNumber(val)} L`, name]
                    }
                  />
                  <Area
                    type="monotone"
                    dataKey="level"
                    stroke="#3B82F6"
                    strokeWidth={2.5}
                    fill="url(#tankLevelGrad)"
                    dot={{ r: 3.5, fill: '#7C3AED' }}
                    activeDot={{ r: 5 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Provenance Table */}
          <div className="overflow-x-auto rounded-xl border border-[#29293E]">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-[#1B1B30] border-b border-[#29293E] text-left text-[10.5px] font-bold uppercase tracking-wider text-[#94A3B8]">
                  <th className="py-2 px-3">Date / Point</th>
                  <th className="py-2 px-3 text-right">Level</th>
                  <th className="py-2 px-3 text-right">Consumed</th>
                  <th className="py-2 px-3 text-right">Wasted</th>
                  <th className="py-2 px-3 text-center">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#25253A]">
                {history.points.map((pt, idx) => (
                  <tr key={idx} className={pt.source === 'Live API' ? 'bg-[#211A35]/45' : ''}>
                    <td className="py-2 px-3 font-medium text-[#F8FAFC]">{pt.fullDate}</td>
                    <td className="py-2 px-3 text-right font-bold tabular-nums">{pt.level}%</td>
                    <td className="py-2 px-3 text-right tabular-nums text-[#CBD5E1]">{formatNumber(pt.consumed)} L</td>
                    <td className="py-2 px-3 text-right tabular-nums text-[#94A3B8]">{formatNumber(pt.wasted)} L</td>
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
