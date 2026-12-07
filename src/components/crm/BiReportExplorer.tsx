import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowUpDown,
  BarChart3,
  Download,
  Filter,
  PieChart,
  Search,
  Table2,
  Loader2,
} from 'lucide-react';
import { BiExplorerRow, BiQueryParams, crmApi } from '../../services/crmApi';

interface Props {
  queryParams: BiQueryParams;
  initialDimension?: string;
  title?: string;
  compact?: boolean;
  onCrossFilter?: (dim: string, val: string) => void;
}

const DIMENSIONS = [
  { id: 'pages_entry', label: 'Страницы входа' },
  { id: 'pages_view', label: 'Все просмотренные страницы' },
  { id: 'sources', label: 'Источники трафика' },
  { id: 'search_engines', label: 'Поисковые системы' },
  { id: 'search_phrases', label: 'Поисковые фразы' },
  { id: 'utm_source', label: 'UTM Source' },
  { id: 'utm_campaign', label: 'UTM Campaign (Директ)' },
  { id: 'referrers', label: 'Сайты-рефереры' },
  { id: 'cities', label: 'Города' },
  { id: 'regions', label: 'Регионы / области' },
  { id: 'countries', label: 'Страны' },
  { id: 'devices', label: 'Устройства' },
  { id: 'browsers', label: 'Браузеры' },
  { id: 'os', label: 'Операционные системы' },
];

const METRIC_COLUMNS: Array<{ key: keyof BiExplorerRow; label: string; suffix?: string; format?: 'dur' }> = [
  { key: 'visits', label: 'Визиты' },
  { key: 'users', label: 'Посетители' },
  { key: 'newUsersPct', label: 'Новые %', suffix: '%' },
  { key: 'pageviews', label: 'Просмотры' },
  { key: 'pageDepth', label: 'Глубина' },
  { key: 'avgDurationSec', label: 'Ср. время', format: 'dur' },
  { key: 'bounceRatePct', label: 'Отказы %', suffix: '%' },
  { key: 'goals', label: 'Цели' },
  { key: 'leads', label: 'Заявки БД' },
  { key: 'conversionRatePct', label: 'CR %', suffix: '%' },
  { key: 'sharePct', label: 'Доля %', suffix: '%' },
];

const DONUT_COLORS = ['#0b3d66', '#0284c7', '#e6a417', '#16a34a', '#6366f1', '#ec4899', '#14b8a6', '#f97316', '#94a3b8'];

const formatDur = (sec: number) => {
  if (!sec) return '0 с';
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m}м ${s}с` : `${s} с`;
};

export const BiReportExplorer: React.FC<Props> = ({
  queryParams,
  initialDimension = 'pages_entry',
  title,
  compact = false,
  onCrossFilter,
}) => {
  const [dimension, setDimension] = useState<string>(initialDimension);
  const [viewMode, setViewMode] = useState<'table' | 'bars' | 'donut'>('table');
  const [rows, setRows] = useState<BiExplorerRow[]>([]);
  const [dimLabel, setDimLabel] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState<string>('');
  const [sortKey, setSortKey] = useState<keyof BiExplorerRow>('visits');
  const [sortAsc, setSortAsc] = useState<boolean>(false);
  const [visibleCols, setVisibleCols] = useState<Array<keyof BiExplorerRow>>(
    compact
      ? ['visits', 'users', 'avgDurationSec', 'bounceRatePct', 'sharePct']
      : ['visits', 'users', 'pageviews', 'pageDepth', 'avgDurationSec', 'bounceRatePct', 'leads', 'sharePct']
  );

  useEffect(() => {
    setDimension(initialDimension);
  }, [initialDimension]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    crmApi
      .getBiExplorer({ ...queryParams, dimension, limit: compact ? 15 : 80 })
      .then((res) => {
        if (cancelled) return;
        if (res.status === 'error') {
          setError(res.errorMessage || 'Ошибка загрузки среза');
          setRows([]);
        } else {
          setRows(res.rows || []);
          setDimLabel(res.label || dimension);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message || 'Ошибка API');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [
    dimension,
    queryParams.source,
    queryParams.date1,
    queryParams.date2,
    queryParams.no_robots,
    queryParams.ru_cis_only,
    queryParams.channel,
    queryParams.device,
    queryParams.section,
    queryParams.cross_dim,
    queryParams.cross_val,
    queryParams.force,
    compact,
  ]);

  const toggleCol = (k: keyof BiExplorerRow) => {
    setVisibleCols((prev) =>
      prev.includes(k) ? (prev.length > 1 ? prev.filter((x) => x !== k) : prev) : [...prev, k]
    );
  };

  const handleSort = (k: keyof BiExplorerRow) => {
    if (sortKey === k) {
      setSortAsc(!sortAsc);
    } else {
      setSortKey(k);
      setSortAsc(false);
    }
  };

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = q ? rows.filter((r) => r.key.toLowerCase().includes(q)) : [...rows];
    list.sort((a, b) => {
      const av = Number(a[sortKey] ?? 0);
      const bv = Number(b[sortKey] ?? 0);
      return sortAsc ? av - bv : bv - av;
    });
    return list;
  }, [rows, search, sortKey, sortAsc]);

  const maxPrimary = Math.max(1, ...filteredRows.map((r) => Number(r[sortKey] || r.visits || 0)));

  // Donut slices (top 8 + rest)
  const donutSlices = useMemo(() => {
    const top = filteredRows.slice(0, 8);
    const restSum = filteredRows.slice(8).reduce((acc, r) => acc + (r.visits || 0), 0);
    const items = top.map((r, i) => ({
      label: r.key,
      value: r.visits,
      color: DONUT_COLORS[i % DONUT_COLORS.length],
    }));
    if (restSum > 0) items.push({ label: 'Остальные', value: restSum, color: '#cbd5e1' });
    const total = items.reduce((a, b) => a + b.value, 0) || 1;
    let cum = 0;
    return items.map((it) => {
      const pct = (it.value / total) * 100;
      const start = cum;
      cum += pct;
      return { ...it, pct: Number(pct.toFixed(1)), start };
    });
  }, [filteredRows]);

  const canCrossFilter =
    onCrossFilter &&
    ['cities', 'regions', 'countries', 'pages_entry', 'utm_source', 'utm_campaign', 'search_phrases', 'browsers'].includes(
      dimension
    );

  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <h3 className="text-sm font-extrabold text-[#072640]">
            {title || `Конструктор отчётов: ${dimLabel || dimension}`}
          </h3>
          {!compact && (
            <select
              value={dimension}
              onChange={(e) => setDimension(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-300 bg-slate-50 text-xs font-bold text-[#0b3d66]"
            >
              {DIMENSIONS.map((d) => (
                <option key={d.id} value={d.id}>
                  Срез: {d.label}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!compact && (
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Фильтр по строкам..."
                className="pl-8 pr-2.5 py-1.5 text-xs border border-slate-200 rounded-xl bg-slate-50 w-44 outline-none focus:ring-2 focus:ring-[#0b3d66]"
              />
            </div>
          )}

          {/* View Switcher */}
          <div className="inline-flex bg-slate-100 p-0.5 rounded-xl border border-slate-200 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`px-2 py-1 rounded-lg inline-flex items-center gap-1 cursor-pointer ${
                viewMode === 'table' ? 'bg-white text-[#0b3d66] shadow-xs' : 'text-slate-600'
              }`}
            >
              <Table2 className="w-3 h-3" /> Таблица
            </button>
            <button
              type="button"
              onClick={() => setViewMode('bars')}
              className={`px-2 py-1 rounded-lg inline-flex items-center gap-1 cursor-pointer ${
                viewMode === 'bars' ? 'bg-white text-[#0b3d66] shadow-xs' : 'text-slate-600'
              }`}
            >
              <BarChart3 className="w-3 h-3" /> Столбцы
            </button>
            <button
              type="button"
              onClick={() => setViewMode('donut')}
              className={`px-2 py-1 rounded-lg inline-flex items-center gap-1 cursor-pointer ${
                viewMode === 'donut' ? 'bg-white text-[#0b3d66] shadow-xs' : 'text-slate-600'
              }`}
            >
              <PieChart className="w-3 h-3" /> Доли
            </button>
          </div>

          <a
            href={crmApi.getBiExportCsvUrl({ ...queryParams, dimension })}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-[11px] font-bold"
            title="Скачать этот срез в CSV (Excel)"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </a>
        </div>
      </div>

      {/* Column Picker (full mode) */}
      {!compact && viewMode === 'table' && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-[11px] font-bold text-slate-400 mr-1">Колонки:</span>
          {METRIC_COLUMNS.map((c) => {
            const on = visibleCols.includes(c.key);
            return (
              <button
                key={c.key}
                type="button"
                onClick={() => toggleCol(c.key)}
                className={`px-2 py-0.5 rounded-md text-[10px] font-bold border cursor-pointer ${
                  on
                    ? 'bg-[#0b3d66] text-white border-[#0b3d66]'
                    : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {c.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Body */}
      {loading ? (
        <div className="py-10 flex items-center justify-center gap-2 text-xs text-slate-400">
          <Loader2 className="w-4 h-4 animate-spin" /> Загружаю срез данных...
        </div>
      ) : error ? (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold">
          {error}
        </div>
      ) : filteredRows.length === 0 ? (
        <div className="py-8 text-center text-xs text-slate-400">
          По этому срезу и выбранным фильтрам данных нет.
        </div>
      ) : viewMode === 'table' ? (
        <div className="overflow-x-auto max-h-[460px] overflow-y-auto">
          <table className="w-full text-xs">
            <thead className="sticky top-0 bg-slate-50 border-b border-slate-200">
              <tr className="text-left text-[11px] text-slate-500">
                <th className="py-2.5 px-3">{dimLabel || 'Значение'}</th>
                {METRIC_COLUMNS.filter((c) => visibleCols.includes(c.key)).map((c) => (
                  <th
                    key={c.key}
                    onClick={() => handleSort(c.key)}
                    className="py-2.5 px-2 text-right cursor-pointer hover:text-[#0b3d66] select-none whitespace-nowrap"
                  >
                    <span className="inline-flex items-center gap-1">
                      {c.label}
                      <ArrowUpDown className={`w-3 h-3 ${sortKey === c.key ? 'text-[#0b3d66]' : 'text-slate-300'}`} />
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRows.map((row) => (
                <tr key={row.key} className="hover:bg-slate-50 group">
                  <td className="py-2.5 px-3 max-w-xs">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-slate-800 truncate" title={row.key}>
                        {row.key}
                      </span>
                      {canCrossFilter && (
                        <button
                          type="button"
                          onClick={() => onCrossFilter?.(dimension, row.key)}
                          className="opacity-0 group-hover:opacity-100 text-[#0b3d66] hover:bg-sky-100 p-0.5 rounded transition-opacity cursor-pointer"
                          title="Фильтровать весь дашборд по этой строке"
                        >
                          <Filter className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                    <div className="w-full h-1 bg-slate-100 rounded-full mt-1 overflow-hidden">
                      <div
                        className="h-full bg-[#0b3d66]/70 rounded-full"
                        style={{ width: `${Math.min(100, (Number(row[sortKey] || row.visits) / maxPrimary) * 100)}%` }}
                      />
                    </div>
                  </td>
                  {METRIC_COLUMNS.filter((c) => visibleCols.includes(c.key)).map((c) => {
                    const val = Number(row[c.key] ?? 0);
                    const rendered = c.format === 'dur' ? formatDur(val) : `${val}${c.suffix || ''}`;
                    return (
                      <td
                        key={c.key}
                        className={`py-2.5 px-2 text-right whitespace-nowrap font-mono ${
                          c.key === 'leads' && val > 0
                            ? 'font-black text-emerald-700'
                            : c.key === 'bounceRatePct' && val >= 35
                              ? 'text-rose-600 font-bold'
                              : c.key === 'visits'
                                ? 'font-bold text-[#072640]'
                                : 'text-slate-600'
                        }`}
                      >
                        {rendered}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : viewMode === 'bars' ? (
        <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
          {filteredRows.slice(0, 20).map((row) => {
            const val = Number(row[sortKey] || row.visits);
            const pct = Math.min(100, (val / maxPrimary) * 100);
            return (
              <div key={row.key} className="space-y-1 text-xs">
                <div className="flex justify-between gap-3">
                  <span className="font-bold text-slate-800 truncate">{row.key}</span>
                  <span className="font-mono font-extrabold text-[#0b3d66] whitespace-nowrap">
                    {row.visits} виз. · {row.users} уник. ({row.sharePct}%)
                  </span>
                </div>
                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-[#0b3d66] to-sky-500 rounded-full" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center py-2">
          <div className="flex justify-center">
            <svg viewBox="0 0 42 42" className="w-52 h-52">
              <circle cx="21" cy="21" r="15.915" fill="transparent" stroke="#f1f5f9" strokeWidth="6" />
              {donutSlices.map((sl, i) => (
                <circle
                  key={i}
                  cx="21"
                  cy="21"
                  r="15.915"
                  fill="transparent"
                  stroke={sl.color}
                  strokeWidth="6"
                  strokeDasharray={`${sl.pct} ${100 - sl.pct}`}
                  strokeDashoffset={25 - sl.start}
                />
              ))}
              <text x="21" y="20.5" textAnchor="middle" fontSize="4.6" fontWeight="800" fill="#072640">
                {filteredRows.reduce((a, b) => a + b.visits, 0)}
              </text>
              <text x="21" y="24.5" textAnchor="middle" fontSize="2.2" fill="#64748b">
                визитов
              </text>
            </svg>
          </div>
          <div className="space-y-2 text-xs">
            {donutSlices.map((sl, i) => (
              <div key={i} className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 truncate">
                  <span className="w-3 h-3 rounded-sm shrink-0" style={{ backgroundColor: sl.color }} />
                  <span className="font-semibold text-slate-700 truncate">{sl.label}</span>
                </span>
                <span className="font-mono font-bold text-[#072640] whitespace-nowrap">
                  {sl.value} ({sl.pct}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
