import React, { useState } from 'react';
import { BarChart2, TrendingUp, Layers, Activity } from 'lucide-react';
import { BiOverviewResponse } from '../../services/crmApi';

type TimePoint = NonNullable<BiOverviewResponse['timeseries']>[number];

export type ChartType = 'area' | 'line' | 'bar' | 'combo';
export type GroupType = 'auto' | 'hour' | 'day' | 'week' | 'month';

interface Props {
  series: TimePoint[];
  group: GroupType;
  effectiveGroup: string;
  chartType: ChartType;
  selectedMetrics: string[];
  compare: boolean;
  onGroupChange: (g: GroupType) => void;
  onChartTypeChange: (t: ChartType) => void;
  onMetricsChange: (m: string[]) => void;
}

const METRIC_META: Record<
  string,
  { label: string; color: string; fill: string; key: keyof TimePoint; suffix?: string }
> = {
  visits: { label: 'Визиты', color: '#0b3d66', fill: 'rgba(11,61,102,0.16)', key: 'visits' },
  users: { label: 'Посетители', color: '#0284c7', fill: 'rgba(2,132,199,0.14)', key: 'users' },
  newUsers: { label: 'Новые', color: '#0d9488', fill: 'rgba(13,148,136,0.14)', key: 'newUsers' },
  pageviews: { label: 'Просмотры', color: '#6366f1', fill: 'rgba(99,102,241,0.13)', key: 'pageviews' },
  avgDurationSec: { label: 'Время (с)', color: '#d97706', fill: 'rgba(217,119,6,0.13)', key: 'avgDurationSec', suffix: ' с' },
  bounceRatePct: { label: 'Отказы %', color: '#e11d48', fill: 'rgba(225,29,72,0.12)', key: 'bounceRatePct', suffix: '%' },
  goals: { label: 'Цели', color: '#ca8a04', fill: 'rgba(202,138,4,0.14)', key: 'goals' },
  leads: { label: 'Заявки БД', color: '#16a34a', fill: 'rgba(22,163,74,0.18)', key: 'leads' },
};

export const BiMainChart: React.FC<Props> = ({
  series,
  group,
  effectiveGroup,
  chartType,
  selectedMetrics,
  compare,
  onGroupChange,
  onChartTypeChange,
  onMetricsChange,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const activeKeys = selectedMetrics.length > 0 ? selectedMetrics.filter((k) => METRIC_META[k]) : ['visits'];

  const toggleMetric = (k: string) => {
    if (activeKeys.includes(k)) {
      if (activeKeys.length > 1) {
        onMetricsChange(activeKeys.filter((m) => m !== k));
      }
    } else {
      onMetricsChange([...activeKeys.slice(-2), k]); // up to 3 simultaneous metrics for crisp readability
    }
  };

  // Compute Y scale across selected primary metrics (+ prevVisits if compare enabled and visits selected)
  const values: number[] = [];
  series.forEach((pt) => {
    activeKeys.forEach((k) => {
      if (chartType === 'combo' && k === 'leads') return;
      values.push(Number(pt[METRIC_META[k].key] || 0));
    });
    if (compare && activeKeys.includes('visits')) {
      values.push(Number(pt.prevVisits || 0));
    }
  });
  const maxY = Math.max(1, ...values);
  const maxLeads = Math.max(1, ...series.map((p) => p.leads || 0));

  const W = 760;
  const H = 240;
  const padL = 42;
  const padR = 24;
  const padT = 18;
  const padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const getX = (idx: number) => {
    if (series.length <= 1) return padL + plotW / 2;
    return padL + (idx / (series.length - 1)) * plotW;
  };
  const getY = (val: number, scaleMax = maxY) => padT + plotH - (Math.max(0, val) / scaleMax) * plotH;

  const buildPath = (pts: Array<{ x: number; y: number }>) =>
    pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');

  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
      {/* Chart Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-extrabold text-[#072640]">
            Динамика показателей ({effectiveGroup === 'hour' ? 'по часам' : effectiveGroup === 'week' ? 'по неделям' : effectiveGroup === 'month' ? 'по месяцам' : 'по дням'})
          </h2>
          <p className="text-[11px] text-slate-500">
            Выберите до 3 метрик, тип отображения и группировку — как в конструкторе Яндекс.Метрики
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Chart Type */}
          <div className="inline-flex bg-slate-100 p-0.5 rounded-xl border border-slate-200 text-[11px] font-bold">
            {(
              [
                ['area', 'Область', Layers],
                ['line', 'Линия', TrendingUp],
                ['bar', 'Столбцы', BarChart2],
                ['combo', 'Комбо+Лиды', Activity],
              ] as const
            ).map(([t, label, Icon]) => (
              <button
                key={t}
                type="button"
                onClick={() => onChartTypeChange(t)}
                className={`px-2.5 py-1 rounded-lg inline-flex items-center gap-1 cursor-pointer ${
                  chartType === t ? 'bg-white text-[#0b3d66] shadow-xs' : 'text-slate-600'
                }`}
              >
                <Icon className="w-3 h-3" /> {label}
              </button>
            ))}
          </div>

          {/* Grouping */}
          <div className="inline-flex bg-slate-100 p-0.5 rounded-xl border border-slate-200 text-[11px] font-bold">
            {(
              [
                ['auto', 'Авто'],
                ['hour', 'Час'],
                ['day', 'День'],
                ['week', 'Нед'],
                ['month', 'Мес'],
              ] as const
            ).map(([g, label]) => (
              <button
                key={g}
                type="button"
                onClick={() => onGroupChange(g)}
                className={`px-2 py-1 rounded-lg cursor-pointer ${
                  group === g ? 'bg-white text-[#0b3d66] shadow-xs' : 'text-slate-600'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Metric Chips */}
      <div className="flex flex-wrap items-center gap-1.5">
        {Object.entries(METRIC_META).map(([k, meta]) => {
          const active = activeKeys.includes(k);
          return (
            <button
              key={k}
              type="button"
              onClick={() => toggleMetric(k)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                active
                  ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: meta.color }} />
              {meta.label}
            </button>
          );
        })}
        {compare && activeKeys.includes('visits') && (
          <span className="ml-2 inline-flex items-center gap-1.5 text-[11px] text-slate-500 font-semibold">
            <span className="w-4 border-t-2 border-dashed border-slate-400 inline-block" /> Прошлый период (визиты)
          </span>
        )}
      </div>

      {/* SVG Plot */}
      {series.length === 0 ? (
        <div className="h-56 flex items-center justify-center text-xs text-slate-400">
          Нет данных за выбранный период и сегмент.
        </div>
      ) : (
        <div className="relative w-full h-60 select-none">
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-full overflow-visible">
            {/* Horizontal gridlines */}
            {[0, 0.25, 0.5, 0.75, 1].map((g) => {
              const y = padT + plotH - g * plotH;
              return (
                <g key={g}>
                  <line x1={padL} x2={W - padR} y1={y} y2={y} stroke="#e2e8f0" strokeDasharray="3 3" />
                  <text x={padL - 6} y={y + 3} textAnchor="end" fontSize="9.5" fill="#94a3b8">
                    {Math.round(maxY * g)}
                  </text>
                </g>
              );
            })}

            {/* Comparison previous period dashed line */}
            {compare && activeKeys.includes('visits') && series.some((p) => p.prevVisits > 0) && (
              <path
                d={buildPath(series.map((p, i) => ({ x: getX(i), y: getY(p.prevVisits) })))}
                fill="none"
                stroke="#94a3b8"
                strokeWidth="1.75"
                strokeDasharray="5 4"
              />
            )}

            {/* BAR MODE */}
            {chartType === 'bar' &&
              series.map((pt, idx) => {
                const slotW = plotW / Math.max(series.length, 1);
                const groupW = Math.min(28, slotW * 0.72);
                const singleW = Math.max(3, groupW / activeKeys.length);
                const baseX = padL + idx * slotW + (slotW - groupW) / 2;
                return (
                  <g key={pt.start}>
                    {activeKeys.map((k, ki) => {
                      const meta = METRIC_META[k];
                      const val = Number(pt[meta.key] || 0);
                      const y = getY(val);
                      const bh = Math.max(val > 0 ? 2 : 0, padT + plotH - y);
                      return (
                        <rect
                          key={k}
                          x={baseX + ki * singleW}
                          y={y}
                          width={Math.max(2, singleW - 1)}
                          height={bh}
                          rx="2"
                          fill={meta.color}
                          opacity={hoverIdx === idx ? 1 : 0.85}
                        />
                      );
                    })}
                  </g>
                );
              })}

            {/* AREA / LINE / COMBO MODES */}
            {(chartType === 'area' || chartType === 'line' || chartType === 'combo') &&
              activeKeys.map((k) => {
                if (chartType === 'combo' && k === 'leads') return null;
                const meta = METRIC_META[k];
                const pts = series.map((pt, i) => ({ x: getX(i), y: getY(Number(pt[meta.key] || 0)) }));
                const lineD = buildPath(pts);
                const areaD = `${lineD} L ${pts[pts.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;
                return (
                  <g key={k}>
                    {(chartType === 'area' || chartType === 'combo') && (
                      <path d={areaD} fill={meta.fill} />
                    )}
                    <path d={lineD} fill="none" stroke={meta.color} strokeWidth="2.3" strokeLinejoin="round" />
                    {series.length <= 35 &&
                      pts.map((p, i) => (
                        <circle
                          key={i}
                          cx={p.x}
                          cy={p.y}
                          r={hoverIdx === i ? 4.5 : 2.5}
                          fill="#fff"
                          stroke={meta.color}
                          strokeWidth="2"
                        />
                      ))}
                  </g>
                );
              })}

            {/* COMBO OVERLAY: Real Leads Bars */}
            {chartType === 'combo' &&
              series.map((pt, idx) => {
                if (!pt.leads) return null;
                const x = getX(idx);
                const y = getY(pt.leads, maxLeads * 1.4);
                const h = Math.max(4, padT + plotH - y);
                return (
                  <rect
                    key={`l-${idx}`}
                    x={x - 5}
                    y={y}
                    width="10"
                    height={h}
                    rx="3"
                    fill="#16a34a"
                    opacity="0.88"
                  />
                );
              })}

            {/* X-Axis Labels + Invisible Hover Targets */}
            {series.map((pt, idx) => {
              const x = chartType === 'bar'
                ? padL + idx * (plotW / Math.max(series.length, 1)) + plotW / Math.max(series.length, 1) / 2
                : getX(idx);
              const showLbl =
                series.length <= 14 || idx % Math.ceil(series.length / 11) === 0 || idx === series.length - 1;
              const hitW = plotW / Math.max(series.length, 1);
              return (
                <g key={`x-${idx}`}>
                  {showLbl && (
                    <text x={x} y={H - 10} textAnchor="middle" fontSize="9.5" fill="#64748b">
                      {pt.label}
                    </text>
                  )}
                  {hoverIdx === idx && (
                    <line x1={x} x2={x} y1={padT} y2={padT + plotH} stroke="#0b3d66" strokeWidth="1" strokeDasharray="3 3" opacity="0.5" />
                  )}
                  <rect
                    x={x - hitW / 2}
                    y={padT}
                    width={hitW}
                    height={plotH}
                    fill="transparent"
                    className="cursor-crosshair"
                    onMouseEnter={() => setHoverIdx(idx)}
                    onMouseLeave={() => setHoverIdx(null)}
                  />
                </g>
              );
            })}
          </svg>

          {/* Floating Tooltip */}
          {hoverIdx !== null && series[hoverIdx] && (
            <div className="absolute top-2 right-3 bg-[#072640]/95 text-white text-[11px] px-3.5 py-2.5 rounded-xl shadow-xl border border-white/10 pointer-events-none space-y-1 min-w-[180px]">
              <div className="font-extrabold text-[#e6a417] border-b border-white/10 pb-1">
                {series[hoverIdx].start === series[hoverIdx].end
                  ? series[hoverIdx].start
                  : `${series[hoverIdx].start} — ${series[hoverIdx].end}`}
              </div>
              {activeKeys.map((k) => {
                const m = METRIC_META[k];
                return (
                  <div key={k} className="flex items-center justify-between gap-4">
                    <span className="flex items-center gap-1.5 text-slate-200">
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: m.color }} />
                      {m.label}:
                    </span>
                    <strong className="font-mono">
                      {series[hoverIdx][m.key]}
                      {m.suffix || ''}
                    </strong>
                  </div>
                );
              })}
              {compare && activeKeys.includes('visits') && (
                <div className="flex items-center justify-between gap-4 text-slate-400 pt-1 border-t border-white/10">
                  <span>Прошлый период:</span>
                  <strong className="font-mono">{series[hoverIdx].prevVisits}</strong>
                </div>
              )}
              {!activeKeys.includes('leads') && series[hoverIdx].leads > 0 && (
                <div className="flex items-center justify-between gap-4 text-emerald-300">
                  <span>Заявки БД:</span>
                  <strong className="font-mono">{series[hoverIdx].leads}</strong>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
