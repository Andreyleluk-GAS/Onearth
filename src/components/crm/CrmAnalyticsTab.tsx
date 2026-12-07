import React, { useState, useEffect, useCallback } from 'react';
import {
  Activity,
  BarChart3,
  Clock,
  ExternalLink,
  Globe,
  Monitor,
  RefreshCw,
  Search,
  Smartphone,
  Target,
  TrendingDown,
  TrendingUp,
  Users,
  Eye,
  AlertCircle,
  Zap,
} from 'lucide-react';
import { crmApi, LiveAnalyticsResponse, MetrikaProxyResponse } from '../../services/crmApi';

interface Props {
  onOpenSettings: () => void;
}

type PeriodType = 'today' | '7d' | '30d' | '90d';
type SourceMode = 'live' | 'metrika';

const GOAL_LABELS: Record<string, string> = {
  lead_quote_request: 'Запрос КП (форма)',
  lead_tz_submit: 'Отправка ТЗ',
  lead_tz_copy: 'Копирование ТЗ',
  lead_quote_copy: 'Копирование КП',
  phone_click: 'Клик по телефону',
  email_click: 'Клик по email',
  license_zoom_view: 'Просмотр лицензии КНР',
  cad_build: 'Расчёт в Online CAD',
  cad_export_pdf: 'Скачивание PDF ЕСКД',
  cad_export_dxf: 'Скачивание DXF',
  cad_export_step: 'Скачивание 3D STEP',
};

const formatDuration = (sec: number) => {
  if (!sec) return '0 с';
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m} мин ${s} с` : `${s} с`;
};

const DeltaBadge: React.FC<{ val: number | null }> = ({ val }) => {
  if (val === null || val === undefined) {
    return <span className="text-[10px] text-slate-400 font-medium">нет базы</span>;
  }
  const positive = val >= 0;
  return (
    <span
      className={`inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
        positive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
      }`}
    >
      {positive ? <TrendingUp className="w-2.5 h-2.5" /> : <TrendingDown className="w-2.5 h-2.5" />}
      {positive ? `+${val}%` : `${val}%`}
    </span>
  );
};

export const CrmAnalyticsTab: React.FC<Props> = ({ onOpenSettings }) => {
  const [period, setPeriod] = useState<PeriodType>('30d');
  const [sourceMode, setSourceMode] = useState<SourceMode>('live');
  const [live, setLive] = useState<LiveAnalyticsResponse | null>(null);
  const [metrika, setMetrika] = useState<MetrikaProxyResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const loadData = useCallback(
    async (forceMetrika = false) => {
      setLoading(true);
      setError(null);
      try {
        const [liveRes, metrikaRes] = await Promise.all([
          crmApi.getLiveAnalytics(period),
          crmApi.getMetrikaAnalytics(period, forceMetrika),
        ]);
        setLive(liveRes);
        setMetrika(metrikaRes);
      } catch (err: any) {
        setError(err?.message || 'Не удалось загрузить аналитику');
      } finally {
        setLoading(false);
      }
    },
    [period]
  );

  useEffect(() => {
    loadData(false);
    const id = setInterval(() => {
      crmApi.getLiveAnalytics(period).then(setLive).catch(() => {});
    }, 30000);
    return () => clearInterval(id);
  }, [period, loadData]);

  const series = live?.timeseries || [];
  const maxVal = Math.max(1, ...series.map((p) => Math.max(p.pageviews, p.visits)));

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Control Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-extrabold text-[#072640] flex items-center gap-2">
              <BarChart3 className="w-6 h-6 text-[#0b3d66]" />
              <span>Живая аналитика и метрика посещаемости</span>
            </h1>
            {live && (
              <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold px-2.5 py-0.5 rounded-full">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Онлайн сейчас: {live.kpi.onlineNow}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            100% реальные данные из серверной БД VPS (без заглушек) + серверный прокси Яндекс.Метрики API v1
            {live?.kpi.lastUpdated ? ` · Обновлено: ${live.kpi.lastUpdated}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Source Toggle */}
          <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-bold">
            <button
              type="button"
              onClick={() => setSourceMode('live')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                sourceMode === 'live' ? 'bg-[#0b3d66] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Live-аналитика VPS
            </button>
            <button
              type="button"
              onClick={() => setSourceMode('metrika')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                sourceMode === 'metrika' ? 'bg-[#0b3d66] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>Яндекс.Метрика</span>
              <span
                className={`w-2 h-2 rounded-full ${
                  metrika?.status === 'connected' ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
              />
            </button>
          </div>

          {/* Period Selector */}
          <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-bold">
            {(
              [
                ['today', 'Сегодня'],
                ['7d', '7 дн'],
                ['30d', '30 дн'],
                ['90d', '90 дн'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setPeriod(val)}
                className={`px-2.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                  period === val ? 'bg-white text-[#0b3d66] shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => loadData(true)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold border border-slate-200 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Обновить</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* ================================================================= */}
      {/* SOURCE 1: FIRST-PARTY LIVE ANALYTICS FROM VPS SQLITE              */}
      {/* ================================================================= */}
      {sourceMode === 'live' && live && (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between text-slate-400 mb-1">
                <span className="text-[11px] font-bold uppercase">Визиты</span>
                <Activity className="w-4 h-4 text-[#0b3d66]" />
              </div>
              <div className="text-2xl font-black text-[#072640]">{live.kpi.visits}</div>
              <div className="mt-1">
                <DeltaBadge val={live.kpi.visitsDeltaPct} />
              </div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between text-slate-400 mb-1">
                <span className="text-[11px] font-bold uppercase">Уникальные</span>
                <Users className="w-4 h-4 text-sky-600" />
              </div>
              <div className="text-2xl font-black text-[#072640]">{live.kpi.users}</div>
              <div className="mt-1">
                <DeltaBadge val={live.kpi.usersDeltaPct} />
              </div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between text-slate-400 mb-1">
                <span className="text-[11px] font-bold uppercase">Просмотры</span>
                <Eye className="w-4 h-4 text-indigo-600" />
              </div>
              <div className="text-2xl font-black text-[#072640]">{live.kpi.pageviews}</div>
              <div className="mt-1">
                <DeltaBadge val={live.kpi.pageviewsDeltaPct} />
              </div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between text-slate-400 mb-1">
                <span className="text-[11px] font-bold uppercase">Ср. время</span>
                <Clock className="w-4 h-4 text-amber-600" />
              </div>
              <div className="text-xl font-black text-[#072640]">{formatDuration(live.kpi.avgDurationSec)}</div>
              <div className="text-[11px] text-slate-500 mt-1">Отказы: {live.kpi.bounceRatePct}%</div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between text-slate-400 mb-1">
                <span className="text-[11px] font-bold uppercase">Цели / клики</span>
                <Zap className="w-4 h-4 text-[#e6a417]" />
              </div>
              <div className="text-2xl font-black text-[#072640]">{live.kpi.goals}</div>
              <div className="text-[11px] text-slate-500 mt-1">Тел., email, CAD, КП</div>
            </div>

            <div className="bg-gradient-to-br from-[#0b3d66] to-[#072640] p-4 rounded-2xl text-white shadow-sm">
              <div className="flex items-center justify-between text-slate-300 mb-1">
                <span className="text-[11px] font-bold uppercase">Заявки (БД)</span>
                <Target className="w-4 h-4 text-[#e6a417]" />
              </div>
              <div className="text-2xl font-black text-white">{live.kpi.leads}</div>
              <div className="text-[11px] text-[#e6a417] font-bold mt-1">
                Конверсия CR: {live.kpi.conversionRatePct}%
              </div>
            </div>
          </div>

          {/* Dynamics Chart + Conversion Funnel */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-sm font-extrabold text-[#072640]">
                    Динамика посещаемости ({period === 'today' ? 'по часам' : 'по дням'})
                  </h2>
                  <p className="text-[11px] text-slate-500">Просмотры страниц, визиты и реальные заявки</p>
                </div>
                <div className="flex items-center gap-3 text-[11px] font-semibold">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-sky-200 inline-block" /> Просмотры
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#0b3d66] inline-block" /> Визиты
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#e6a417] inline-block" /> Заявки
                  </span>
                </div>
              </div>

              <div className="relative h-52 w-full">
                <svg viewBox="0 0 700 200" className="w-full h-full overflow-visible">
                  {[0, 0.25, 0.5, 0.75, 1].map((g) => (
                    <g key={g}>
                      <line
                        x1="32"
                        x2="695"
                        y1={170 - g * 150}
                        y2={170 - g * 150}
                        stroke="#e2e8f0"
                        strokeDasharray="3 3"
                      />
                      <text x="26" y={174 - g * 150} textAnchor="end" fontSize="9" fill="#94a3b8">
                        {Math.round(maxVal * g)}
                      </text>
                    </g>
                  ))}

                  {series.map((pt, idx) => {
                    const step = 660 / Math.max(series.length, 1);
                    const x = 36 + idx * step;
                    const barW = Math.max(4, Math.min(18, step * 0.65));
                    const pvH = (pt.pageviews / maxVal) * 150;
                    const vH = (pt.visits / maxVal) * 150;
                    const showLabel =
                      series.length <= 12 || idx % Math.ceil(series.length / 10) === 0 || idx === series.length - 1;
                    return (
                      <g
                        key={pt.bucket}
                        onMouseEnter={() => setHoverIdx(idx)}
                        onMouseLeave={() => setHoverIdx(null)}
                        className="cursor-pointer"
                      >
                        <rect
                          x={x}
                          y={170 - pvH}
                          width={barW}
                          height={Math.max(pvH, pt.pageviews > 0 ? 2 : 0)}
                          rx="2"
                          fill="#bae6fd"
                        />
                        <rect
                          x={x + barW * 0.18}
                          y={170 - vH}
                          width={barW * 0.64}
                          height={Math.max(vH, pt.visits > 0 ? 2 : 0)}
                          rx="2"
                          fill="#0b3d66"
                        />
                        {pt.leads > 0 && (
                          <circle cx={x + barW / 2} cy={Math.max(16, 170 - pvH - 8)} r="4" fill="#e6a417" />
                        )}
                        {showLabel && (
                          <text x={x + barW / 2} y="188" textAnchor="middle" fontSize="9" fill="#64748b">
                            {pt.label}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </svg>

                {hoverIdx !== null && series[hoverIdx] && (
                  <div className="absolute top-1 right-2 bg-[#072640] text-white text-[11px] px-3 py-2 rounded-xl shadow-lg pointer-events-none">
                    <div className="font-bold text-[#e6a417]">{series[hoverIdx].label}</div>
                    <div>Визиты: {series[hoverIdx].visits} · Уник.: {series[hoverIdx].users}</div>
                    <div>Просмотры: {series[hoverIdx].pageviews} · Цели: {series[hoverIdx].goals} · Заявки: {series[hoverIdx].leads}</div>
                  </div>
                )}
              </div>
            </div>

            {/* Funnel */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
              <div>
                <h2 className="text-sm font-extrabold text-[#072640] mb-1">Воронка конверсии сайта</h2>
                <p className="text-[11px] text-slate-500 mb-4">От первого визита до реальной заявки в CRM</p>
                <div className="space-y-3.5">
                  {live.funnel.map((step, i) => (
                    <div key={step.stage}>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-semibold text-slate-700">
                          {i + 1}. {step.stage}
                        </span>
                        <span className="font-extrabold text-[#072640]">
                          {step.count} <span className="text-[10px] text-slate-400">({step.pct}%)</span>
                        </span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            i === 0
                              ? 'bg-[#0b3d66]'
                              : i === 1
                                ? 'bg-sky-500'
                                : i === 2
                                  ? 'bg-amber-500'
                                  : 'bg-emerald-500'
                          }`}
                          style={{ width: `${Math.min(100, Math.max(step.count > 0 ? 4 : 0, step.pct))}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {live.goalsBreakdown.length > 0 && (
                <div className="mt-5 pt-4 border-t border-slate-100">
                  <div className="text-[11px] font-bold text-slate-500 uppercase mb-2">Достигнутые цели</div>
                  <div className="flex flex-wrap gap-1.5">
                    {live.goalsBreakdown.slice(0, 6).map((g) => (
                      <span
                        key={g.name}
                        className="text-[11px] bg-amber-50 text-amber-900 border border-amber-200 px-2 py-0.5 rounded-lg font-semibold"
                      >
                        {GOAL_LABELS[g.name] || g.name}: <strong>{g.count}</strong>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Popular Pages + Sources & Devices */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <h2 className="text-sm font-extrabold text-[#072640] mb-3">Популярные страницы (реальные просмотры)</h2>
              {live.popularPages.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">
                  Данные появятся автоматически сразу после первых посещений сайта пользователями.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="text-left text-[11px] text-slate-400 border-b border-slate-100">
                        <th className="py-2 pr-3">Страница</th>
                        <th className="py-2 px-2 text-right">Просмотры</th>
                        <th className="py-2 px-2 text-right">Уник.</th>
                        <th className="py-2 px-2 text-right">Доля</th>
                        <th className="py-2 pl-2 text-right">Заявки</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {live.popularPages.map((p) => (
                        <tr key={p.path} className="hover:bg-slate-50">
                          <td className="py-2.5 pr-3">
                            <div className="font-bold text-[#0b3d66] font-mono text-[11px]">{p.path}</div>
                            <div className="text-[11px] text-slate-500 truncate max-w-md">{p.title}</div>
                          </td>
                          <td className="py-2.5 px-2 text-right font-bold text-slate-800">{p.views}</td>
                          <td className="py-2.5 px-2 text-right text-slate-600">{p.uniqueViews}</td>
                          <td className="py-2.5 px-2 text-right text-slate-500">{p.sharePct}%</td>
                          <td className="py-2.5 pl-2 text-right">
                            {p.leadsGenerated > 0 ? (
                              <span className="bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full">
                                {p.leadsGenerated}
                              </span>
                            ) : (
                              <span className="text-slate-300">0</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="space-y-6">
              {/* Traffic Sources */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                <h2 className="text-sm font-extrabold text-[#072640] mb-3">Источники трафика</h2>
                {live.sources.length === 0 ? (
                  <p className="text-xs text-slate-400">Пока нет визитов за выбранный период.</p>
                ) : (
                  <div className="space-y-2.5">
                    {live.sources.map((s) => (
                      <div key={s.name} className="text-xs">
                        <div className="flex justify-between mb-1">
                          <span className="font-semibold text-slate-700 truncate">{s.name}</span>
                          <span className="font-bold text-[#072640]">
                            {s.visits} ({s.sharePct}%)
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div className="h-full bg-[#0b3d66] rounded-full" style={{ width: `${s.sharePct}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Geography & Devices */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                <div>
                  <h2 className="text-sm font-extrabold text-[#072640] mb-2 flex items-center gap-1.5">
                    <Globe className="w-4 h-4 text-[#0b3d66]" /> География (по IP)
                  </h2>
                  {live.geography.length === 0 ? (
                    <p className="text-xs text-slate-400">Нет данных</p>
                  ) : (
                    <div className="space-y-1.5 text-xs">
                      {live.geography.slice(0, 6).map((g) => (
                        <div key={`${g.region}-${g.country}`} className="flex justify-between">
                          <span className="text-slate-700">
                            {g.region} <span className="text-slate-400">({g.country})</span>
                          </span>
                          <span className="font-bold text-slate-800">{g.visits}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100">
                  <h3 className="text-xs font-extrabold text-[#072640] mb-2">Устройства и браузеры</h3>
                  <div className="flex flex-wrap gap-2">
                    {live.devices.map((d) => (
                      <span
                        key={d.name}
                        className="inline-flex items-center gap-1 bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg text-[11px] font-bold"
                      >
                        {d.name === 'Мобильный' ? <Smartphone className="w-3 h-3" /> : <Monitor className="w-3 h-3" />}
                        {d.name}: {d.sharePct}%
                      </span>
                    ))}
                    {live.browsers.slice(0, 4).map((b) => (
                      <span key={b.name} className="bg-sky-50 text-sky-800 px-2 py-1 rounded-lg text-[11px] font-semibold">
                        {b.name} ({b.sharePct}%)
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* UTM Campaigns (if any) */}
          {live.utmCampaigns.length > 0 && (
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <h2 className="text-sm font-extrabold text-[#072640] mb-3">UTM-кампании (Яндекс.Директ и реклама)</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-left text-[11px] text-slate-400 border-b border-slate-100">
                      <th className="py-2">utm_source</th>
                      <th className="py-2">utm_medium</th>
                      <th className="py-2">utm_campaign</th>
                      <th className="py-2 text-right">Визиты</th>
                      <th className="py-2 text-right">Уник.</th>
                      <th className="py-2 text-right">Заявки</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {live.utmCampaigns.map((u, idx) => (
                      <tr key={idx}>
                        <td className="py-2 font-bold text-[#0b3d66]">{u.source}</td>
                        <td className="py-2 text-slate-600">{u.medium}</td>
                        <td className="py-2 text-slate-800">{u.campaign}</td>
                        <td className="py-2 text-right font-bold">{u.visits}</td>
                        <td className="py-2 text-right">{u.users}</td>
                        <td className="py-2 text-right font-bold text-emerald-700">{u.leads}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Real-time Event Feed */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-extrabold text-[#072640]">Живая лента событий на сайте (последние 50)</h2>
              <span className="text-[11px] text-slate-400">Автообновление каждые 30 сек</span>
            </div>
            {live.recentEvents.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">
                События появятся в реальном времени, как только посетители откроют страницы сайта.
              </p>
            ) : (
              <div className="overflow-x-auto max-h-80 overflow-y-auto">
                <table className="w-full text-xs">
                  <thead className="sticky top-0 bg-white">
                    <tr className="text-left text-[11px] text-slate-400 border-b border-slate-100">
                      <th className="py-2 pr-2">Время (UTC)</th>
                      <th className="py-2 px-2">Тип</th>
                      <th className="py-2 px-2">Страница / Цель</th>
                      <th className="py-2 px-2">Источник</th>
                      <th className="py-2 pl-2">Клиент</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {live.recentEvents.map((ev) => (
                      <tr key={ev.id} className="hover:bg-slate-50">
                        <td className="py-2 pr-2 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                          {ev.createdAt.replace('T', ' ').replace('Z', '')}
                        </td>
                        <td className="py-2 px-2">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              ev.type === 'goal'
                                ? 'bg-amber-100 text-amber-900'
                                : 'bg-sky-50 text-sky-800'
                            }`}
                          >
                            {ev.type === 'goal' ? 'ЦЕЛЬ' : 'ПРОСМОТР'}
                          </span>
                        </td>
                        <td className="py-2 px-2">
                          <span className="font-mono font-bold text-[#0b3d66]">{ev.path}</span>
                          {ev.goalName && (
                            <span className="ml-2 text-amber-800 font-semibold">
                              → {GOAL_LABELS[ev.goalName] || ev.goalName}
                            </span>
                          )}
                        </td>
                        <td className="py-2 px-2 text-slate-600">{ev.source}</td>
                        <td className="py-2 pl-2 text-slate-500">
                          {ev.device} · {ev.browser}
                          {ev.city ? ` · ${ev.city}` : ''}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* ================================================================= */}
      {/* SOURCE 2: SERVER-SIDE YANDEX.METRIKA REPORTING API v1             */}
      {/* ================================================================= */}
      {sourceMode === 'metrika' && metrika && (
        <div className="space-y-6">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-sm font-extrabold text-[#072640]">
                Яндекс.Метрика — счётчик № {metrika.counterId} (серверный прокси)
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Запросы выполняются с VPS (без CORS и утечки токена). Кеш 5 минут.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href={`https://metrika.yandex.ru/dashboard?id=${metrika.counterId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0b3d66] text-white text-xs font-bold"
              >
                Открыть Метрику <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <button
                type="button"
                onClick={onOpenSettings}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold border border-slate-200 cursor-pointer"
              >
                Настроить OAuth-токен
              </button>
            </div>
          </div>

          {metrika.status !== 'connected' ? (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 text-center space-y-3">
              <div className="text-sm font-extrabold text-amber-900">
                {metrika.status === 'no_token'
                  ? 'OAuth-токен Яндекс.Метрики ещё не подключён'
                  : metrika.status === 'pending_accumulation'
                    ? 'Счётчик подключён, но за выбранный период в Яндекс.Метрике ещё 0 визитов'
                    : 'Ошибка получения данных из Яндекс.Метрики'}
              </div>
              {metrika.errorMessage && <p className="text-xs text-amber-800">{metrika.errorMessage}</p>}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="bg-[#0b3d66] text-white px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Перейти в «Настройки» и указать OAuth-токен
                </button>
              </div>
            </div>
          ) : (
            <>
              {metrika.kpi && (
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                  <div className="bg-white p-4 rounded-2xl border border-slate-200">
                    <div className="text-[11px] font-bold text-slate-400 uppercase">Визиты (ЯМ)</div>
                    <div className="text-2xl font-black text-[#072640] mt-1">{metrika.kpi.visits}</div>
                  </div>
                  <div className="bg-white p-4 rounded-2xl border border-slate-200">
                    <div className="text-[11px] font-bold text-slate-400 uppercase">Посетители</div>
                    <div className="text-2xl font-black text-[#072640] mt-1">{metrika.kpi.users}</div>
                  </div>
                  <div className="bg-white p-4 rounded-2xl border border-slate-200">
                    <div className="text-[11px] font-bold text-slate-400 uppercase">Просмотры</div>
                    <div className="text-2xl font-black text-[#072640] mt-1">{metrika.kpi.pageviews}</div>
                  </div>
                  <div className="bg-white p-4 rounded-2xl border border-slate-200">
                    <div className="text-[11px] font-bold text-slate-400 uppercase">Ср. время</div>
                    <div className="text-xl font-black text-[#072640] mt-1">
                      {formatDuration(metrika.kpi.avgDurationSec)}
                    </div>
                  </div>
                  <div className="bg-white p-4 rounded-2xl border border-slate-200">
                    <div className="text-[11px] font-bold text-slate-400 uppercase">Отказы</div>
                    <div className="text-2xl font-black text-[#072640] mt-1">{metrika.kpi.bounceRatePct}%</div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white p-5 rounded-2xl border border-slate-200">
                  <h3 className="text-sm font-extrabold text-[#072640] mb-3 flex items-center gap-1.5">
                    <Search className="w-4 h-4 text-[#0b3d66]" /> Реальные поисковые фразы (Яндекс)
                  </h3>
                  {metrika.searchQueries.length === 0 ? (
                    <p className="text-xs text-slate-400">Поисковых фраз за выбранный период пока нет.</p>
                  ) : (
                    <div className="space-y-2 text-xs">
                      {metrika.searchQueries.map((q) => (
                        <div key={q.query} className="flex justify-between py-1.5 border-b border-slate-100">
                          <span className="font-semibold text-slate-800">{q.query}</span>
                          <span className="font-bold text-[#0b3d66]">{q.visits} визитов</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200">
                  <h3 className="text-sm font-extrabold text-[#072640] mb-3">Источники и география (ЯМ)</h3>
                  <div className="space-y-2 text-xs mb-4">
                    {metrika.sources.map((s) => (
                      <div key={s.name} className="flex justify-between">
                        <span className="text-slate-700">{s.name}</span>
                        <span className="font-bold">
                          {s.visits} ({s.sharePct}%)
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="pt-3 border-t border-slate-100 space-y-1.5 text-xs">
                    {metrika.geography.slice(0, 6).map((g) => (
                      <div key={`${g.region}-${g.country}`} className="flex justify-between">
                        <span className="text-slate-600">
                          {g.region} ({g.country})
                        </span>
                        <span className="font-bold">{g.visits}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};
