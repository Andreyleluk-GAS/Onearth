import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Activity,
  AlertCircle,
  BarChart3,
  Briefcase,
  Clock,
  Compass,
  Eye,
  Layers,
  Megaphone,
  Save,
  Target,
  TrendingDown,
  TrendingUp,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  BiGoalsResponse,
  BiHeatmapResponse,
  BiOverviewResponse,
  BiPreferences,
  BiQueryParams,
  crmApi,
  LiveAnalyticsResponse,
} from '../../services/crmApi';
import { BiFilterBar, BiFilterState, getPresetRange } from './BiFilterBar';
import { BiMainChart, ChartType, GroupType } from './BiMainChart';
import { BiReportExplorer } from './BiReportExplorer';
import {
  BiFunnelAndCities,
  BiGoalsCard,
  BiHeatmapCard,
  BiInsightsCard,
  BiProductMatrixCard,
} from './BiBusinessWidgets';

interface Props {
  onOpenSettings: () => void;
}

type DashboardPreset = 'executive' | 'marketing' | 'audience' | 'explorer';

const DEFAULT_WIDGETS: Record<string, boolean> = {
  kpi: true,
  insights: true,
  mainChart: true,
  productMatrix: true,
  funnel: true,
  heatmap: true,
  goals: true,
  liveFeed: true,
};

const WIDGET_LABELS: Record<string, string> = {
  kpi: 'Карточки KPI (8 метрик)',
  insights: 'Автоматические бизнес-выводы',
  mainChart: 'Главный график динамики',
  productMatrix: 'Матрица спроса по линейкам трансформаторов',
  funnel: 'Воронка конверсии и Топ городов',
  heatmap: 'Тепловая карта активности (7×24)',
  goals: 'Цели Яндекс.Метрики',
  liveFeed: 'Живая лента событий на сайте (VPS)',
};

const formatDur = (sec: number) => {
  if (!sec) return '0 с';
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m} мин ${s} с` : `${s} с`;
};

const DeltaBadge: React.FC<{ val: number | null | undefined }> = ({ val }) => {
  if (val === null || val === undefined) {
    return <span className="text-[10px] text-slate-400">без сравнения</span>;
  }
  const pos = val >= 0;
  return (
    <span
      className={`inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
        pos ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
      }`}
    >
      {pos ? <TrendingUp className="w-2.5 h-2.5" /> : <TrendingDown className="w-2.5 h-2.5" />}
      {pos ? `+${val}%` : `${val}%`}
    </span>
  );
};

export const CrmAnalyticsTab: React.FC<Props> = ({ onOpenSettings }) => {
  const initRange = getPresetRange('30d');
  const [dashboard, setDashboard] = useState<DashboardPreset>('executive');
  const [filters, setFilters] = useState<BiFilterState>({
    source: 'metrika',
    date1: initRange.date1,
    date2: initRange.date2,
    preset: '30d',
    compare: true,
    noRobots: false,
    ruCisOnly: false,
    channel: 'all',
    device: 'all',
    section: 'all',
    crossDim: '',
    crossVal: '',
  });
  const [group, setGroup] = useState<GroupType>('auto');
  const [chartType, setChartType] = useState<ChartType>('area');
  const [chartMetrics, setChartMetrics] = useState<string[]>(['visits', 'users', 'leads']);
  const [visibleWidgets, setVisibleWidgets] = useState<Record<string, boolean>>(DEFAULT_WIDGETS);
  const [isWidgetsModalOpen, setIsWidgetsModalOpen] = useState(false);
  const [savingPrefs, setSavingPrefs] = useState(false);

  const [overview, setOverview] = useState<BiOverviewResponse | null>(null);
  const [heatmap, setHeatmap] = useState<BiHeatmapResponse | null>(null);
  const [goals, setGoals] = useState<BiGoalsResponse | null>(null);
  const [liveFeed, setLiveFeed] = useState<LiveAnalyticsResponse['recentEvents']>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [forceTick, setForceTick] = useState<number>(0);

  // Load saved BI preferences once
  useEffect(() => {
    crmApi
      .getBiPreferences()
      .then((prefs) => {
        if (prefs.defaultDashboard) setDashboard(prefs.defaultDashboard);
        if (prefs.chartType) setChartType(prefs.chartType);
        if (prefs.chartMetrics?.length) setChartMetrics(prefs.chartMetrics);
        if (prefs.visibleWidgets) setVisibleWidgets({ ...DEFAULT_WIDGETS, ...prefs.visibleWidgets });
        setFilters((prev) => ({
          ...prev,
          source: prefs.defaultSource || prev.source,
          noRobots: prefs.defaultNoRobots ?? true,
          ruCisOnly: prefs.defaultRuCisOnly ?? false,
        }));
      })
      .catch(() => {});
  }, []);

  const queryParams: BiQueryParams = useMemo(
    () => ({
      source: filters.source,
      date1: filters.date1,
      date2: filters.date2,
      group,
      compare: filters.compare,
      no_robots: filters.noRobots,
      ru_cis_only: filters.ruCisOnly,
      channel: filters.channel,
      device: filters.device,
      section: filters.section,
      cross_dim: filters.crossDim,
      cross_val: filters.crossVal,
      force: forceTick > 0,
    }),
    [filters, group, forceTick]
  );

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [ov, hm, gl, lf] = await Promise.all([
        crmApi.getBiOverview(queryParams),
        crmApi.getBiHeatmap(queryParams).catch(() => null),
        filters.source === 'metrika' ? crmApi.getBiGoals(queryParams).catch(() => null) : Promise.resolve(null),
        crmApi.getLiveAnalytics('7d').catch(() => null),
      ]);
      setOverview(ov);
      setHeatmap(hm);
      setGoals(gl);
      if (lf?.recentEvents) setLiveFeed(lf.recentEvents);
    } finally {
      setLoading(false);
    }
  }, [queryParams, filters.source]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleFilterPatch = (patch: Partial<BiFilterState>) => {
    setForceTick(0);
    setFilters((prev) => ({ ...prev, ...patch }));
  };

  const handleSavePreferences = async () => {
    setSavingPrefs(true);
    try {
      const payload: BiPreferences = {
        defaultDashboard: dashboard,
        defaultSource: filters.source,
        defaultNoRobots: filters.noRobots,
        defaultRuCisOnly: filters.ruCisOnly,
        chartType,
        chartMetrics,
        visibleWidgets,
      };
      await crmApi.saveBiPreferences(payload);
      setIsWidgetsModalOpen(false);
    } catch (err: any) {
      alert(err?.message || 'Не удалось сохранить настройки дашборда');
    } finally {
      setSavingPrefs(false);
    }
  };

  const kpi = overview?.kpi;

  return (
    <div className="space-y-5 animate-fadeIn">
      {/* Top 4 Business Dashboard Presets */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ['executive', 'Руководитель (Обзор)', Briefcase],
              ['marketing', 'Маркетинг и SEO', Megaphone],
              ['audience', 'Аудитория и Поведение', Users],
              ['explorer', 'Конструктор отчётов', Compass],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setDashboard(id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                dashboard === id
                  ? 'bg-[#072640] text-white border-[#072640] shadow-sm'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon className={`w-4 h-4 ${dashboard === id ? 'text-[#e6a417]' : 'text-[#0b3d66]'}`} />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="text-[11px] text-slate-500 font-semibold hidden xl:block">
          B2B BI Studio · hubeienergy.ru
        </div>
      </div>

      {/* Global Filter & Date Bar */}
      <BiFilterBar
        state={filters}
        onChange={handleFilterPatch}
        onRefresh={() => setForceTick((t) => t + 1)}
        onOpenWidgetsModal={() => setIsWidgetsModalOpen(true)}
        loading={loading}
        onlineNow={kpi?.onlineNow || 0}
        counterId={overview?.counterId || 114211100}
        lastUpdated={kpi?.lastUpdated}
      />

      {/* Token Missing / API Error Banner */}
      {overview && overview.status !== 'connected' && (
        <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-amber-950">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <div className="font-extrabold">
                {overview.status === 'no_token'
                  ? 'Не подключён OAuth-токен Яндекс.Метрики'
                  : 'Ошибка запроса к Яндекс.Метрике'}
              </div>
              <div className="mt-0.5 text-amber-800">{overview.errorMessage}</div>
            </div>
          </div>
          <div className="flex gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleFilterPatch({ source: 'live' })}
              className="px-3.5 py-2 rounded-xl bg-white border border-amber-300 text-amber-950 text-xs font-bold cursor-pointer"
            >
              Открыть Live-трекер VPS
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className="px-3.5 py-2 rounded-xl bg-[#0b3d66] text-white text-xs font-bold cursor-pointer"
            >
              Настройки токена
            </button>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* KPI CARDS (8 business metrics with comparison deltas)             */}
      {/* ================================================================= */}
      {kpi && visibleWidgets.kpi && (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between text-slate-400 text-[10px] font-bold uppercase">
              <span>Визиты</span>
              <Activity className="w-3.5 h-3.5 text-[#0b3d66]" />
            </div>
            <div className="text-xl font-black text-[#072640] mt-1">{kpi.visits}</div>
            <div className="mt-1">
              <DeltaBadge val={kpi.visitsDeltaPct} />
            </div>
          </div>

          <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between text-slate-400 text-[10px] font-bold uppercase">
              <span>Посетители</span>
              <Users className="w-3.5 h-3.5 text-sky-600" />
            </div>
            <div className="text-xl font-black text-[#072640] mt-1">{kpi.users}</div>
            <div className="mt-1">
              <DeltaBadge val={kpi.usersDeltaPct} />
            </div>
          </div>

          <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between text-slate-400 text-[10px] font-bold uppercase">
              <span>Новые</span>
              <UserPlus className="w-3.5 h-3.5 text-teal-600" />
            </div>
            <div className="text-xl font-black text-[#072640] mt-1">{kpi.newUsersPct}%</div>
            <div className="text-[10px] text-slate-400 mt-1">{kpi.newUsers} чел.</div>
          </div>

          <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between text-slate-400 text-[10px] font-bold uppercase">
              <span>Просмотры</span>
              <Eye className="w-3.5 h-3.5 text-indigo-600" />
            </div>
            <div className="text-xl font-black text-[#072640] mt-1">{kpi.pageviews}</div>
            <div className="mt-1">
              <DeltaBadge val={kpi.pageviewsDeltaPct} />
            </div>
          </div>

          <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between text-slate-400 text-[10px] font-bold uppercase">
              <span>Глубина</span>
              <Layers className="w-3.5 h-3.5 text-violet-600" />
            </div>
            <div className="text-xl font-black text-[#072640] mt-1">{kpi.pageDepth}</div>
            <div className="text-[10px] text-slate-400 mt-1">стр. / визит</div>
          </div>

          <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between text-slate-400 text-[10px] font-bold uppercase">
              <span>Ср. время</span>
              <Clock className="w-3.5 h-3.5 text-amber-600" />
            </div>
            <div className="text-lg font-black text-[#072640] mt-1">{formatDur(kpi.avgDurationSec)}</div>
            <div className="text-[10px] text-slate-400 mt-1">на сайте</div>
          </div>

          <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between text-slate-400 text-[10px] font-bold uppercase">
              <span>Отказы</span>
              <BarChart3 className="w-3.5 h-3.5 text-rose-600" />
            </div>
            <div
              className={`text-xl font-black mt-1 ${
                kpi.bounceRatePct <= 20 ? 'text-emerald-700' : kpi.bounceRatePct >= 40 ? 'text-rose-600' : 'text-[#072640]'
              }`}
            >
              {kpi.bounceRatePct}%
            </div>
            <div className="text-[10px] text-slate-400 mt-1">Целей: {kpi.goals}</div>
          </div>

          <div className="bg-gradient-to-br from-[#0b3d66] to-[#072640] p-3.5 rounded-2xl text-white shadow-sm">
            <div className="flex items-center justify-between text-slate-300 text-[10px] font-bold uppercase">
              <span>Заявки БД</span>
              <Target className="w-3.5 h-3.5 text-[#e6a417]" />
            </div>
            <div className="text-xl font-black text-white mt-1">{kpi.leads}</div>
            <div className="text-[10px] text-[#e6a417] font-bold mt-1">CR: {kpi.conversionRatePct}%</div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* PRESET 1: РУКОВОДИТЕЛЬ (ОБЗОР БИЗНЕСА)                            */}
      {/* ================================================================= */}
      {dashboard === 'executive' && overview?.status === 'connected' && (
        <div className="space-y-6">
          {visibleWidgets.insights && overview.insights && <BiInsightsCard insights={overview.insights} />}

          {visibleWidgets.mainChart && (
            <BiMainChart
              series={overview.timeseries || []}
              group={group}
              effectiveGroup={overview.group || 'day'}
              chartType={chartType}
              selectedMetrics={chartMetrics}
              compare={filters.compare}
              onGroupChange={setGroup}
              onChartTypeChange={setChartType}
              onMetricsChange={setChartMetrics}
            />
          )}

          {visibleWidgets.productMatrix && overview.productMatrix && (
            <BiProductMatrixCard
              items={overview.productMatrix}
              onSelectPath={(path) => handleFilterPatch({ crossDim: 'pages_entry', crossVal: path })}
            />
          )}

          {visibleWidgets.funnel && overview.funnel && overview.topCities && (
            <BiFunnelAndCities
              funnel={overview.funnel}
              cities={overview.topCities}
              onSelectCity={(city) => handleFilterPatch({ crossDim: 'cities', crossVal: city })}
            />
          )}

          {visibleWidgets.liveFeed && liveFeed.length > 0 && (
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-extrabold text-[#072640]">
                  Живая лента событий на сайте (реал-тайм VPS, последние 15)
                </h2>
                <span className="text-[11px] text-slate-400">SQLite First-Party Tracker</span>
              </div>
              <div className="overflow-x-auto max-h-60 overflow-y-auto">
                <table className="w-full text-xs">
                  <tbody className="divide-y divide-slate-100">
                    {liveFeed.slice(0, 15).map((ev) => (
                      <tr key={ev.id} className="hover:bg-slate-50">
                        <td className="py-2 pr-2 font-mono text-[11px] text-slate-400 whitespace-nowrap">
                          {ev.createdAt.replace('T', ' ').slice(0, 16)}
                        </td>
                        <td className="py-2 px-2">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              ev.type === 'goal' ? 'bg-amber-100 text-amber-900' : 'bg-sky-50 text-sky-800'
                            }`}
                          >
                            {ev.type === 'goal' ? 'ЦЕЛЬ' : 'ХИТ'}
                          </span>
                        </td>
                        <td className="py-2 px-2 font-mono font-bold text-[#0b3d66]">
                          {ev.path} {ev.goalName ? `→ ${ev.goalName}` : ''}
                        </td>
                        <td className="py-2 px-2 text-slate-600">{ev.source}</td>
                        <td className="py-2 pl-2 text-slate-400 text-right">
                          {ev.device} · {ev.browser}
                          {ev.city ? ` · ${ev.city}` : ''}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* PRESET 2: МАРКЕТИНГ, SEO И ДИРЕКТ                                 */}
      {/* ================================================================= */}
      {dashboard === 'marketing' && overview?.status === 'connected' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <BiReportExplorer
              queryParams={queryParams}
              initialDimension="sources"
              title="Источники трафика"
              compact
            />
            <BiReportExplorer
              queryParams={queryParams}
              initialDimension="search_phrases"
              title="Поисковые фразы"
              compact
              onCrossFilter={(d, v) => handleFilterPatch({ crossDim: d, crossVal: v })}
            />
          </div>

          <BiReportExplorer
            queryParams={queryParams}
            initialDimension="pages_entry"
            title="Посадочные страницы (точки входа, отказы, глубина, заявки)"
            onCrossFilter={(d, v) => handleFilterPatch({ crossDim: d, crossVal: v })}
          />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <BiReportExplorer
              queryParams={queryParams}
              initialDimension="utm_campaign"
              title="UTM-кампании (Яндекс.Директ и реклама)"
              compact
              onCrossFilter={(d, v) => handleFilterPatch({ crossDim: d, crossVal: v })}
            />
            <BiReportExplorer
              queryParams={queryParams}
              initialDimension="referrers"
              title="Сайты-рефереры"
              compact
            />
          </div>

          {visibleWidgets.heatmap && <BiHeatmapCard data={heatmap} />}
          {visibleWidgets.goals && <BiGoalsCard data={goals} />}
        </div>
      )}

      {/* ================================================================= */}
      {/* PRESET 3: АУДИТОРИЯ И ПОВЕДЕНИЕ                                   */}
      {/* ================================================================= */}
      {dashboard === 'audience' && overview?.status === 'connected' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <BiReportExplorer
              queryParams={queryParams}
              initialDimension="cities"
              title="Города посетителей"
              compact
              onCrossFilter={(d, v) => handleFilterPatch({ crossDim: d, crossVal: v })}
            />
            <BiReportExplorer
              queryParams={queryParams}
              initialDimension="countries"
              title="Страны"
              compact
              onCrossFilter={(d, v) => handleFilterPatch({ crossDim: d, crossVal: v })}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <BiReportExplorer queryParams={queryParams} initialDimension="devices" title="Устройства" compact />
            <BiReportExplorer
              queryParams={queryParams}
              initialDimension="browsers"
              title="Браузеры"
              compact
              onCrossFilter={(d, v) => handleFilterPatch({ crossDim: d, crossVal: v })}
            />
            <BiReportExplorer queryParams={queryParams} initialDimension="os" title="Операционные системы" compact />
          </div>

          {visibleWidgets.heatmap && <BiHeatmapCard data={heatmap} />}
        </div>
      )}

      {/* ================================================================= */}
      {/* PRESET 4: КОНСТРУКТОР ОТЧЁТОВ (СВОБОДНЫЙ АНАЛИЗ)                  */}
      {/* ================================================================= */}
      {dashboard === 'explorer' && overview?.status === 'connected' && (
        <div className="space-y-6">
          <BiMainChart
            series={overview.timeseries || []}
            group={group}
            effectiveGroup={overview.group || 'day'}
            chartType={chartType}
            selectedMetrics={chartMetrics}
            compare={filters.compare}
            onGroupChange={setGroup}
            onChartTypeChange={setChartType}
            onMetricsChange={setChartMetrics}
          />

          <BiReportExplorer
            queryParams={queryParams}
            initialDimension="pages_entry"
            onCrossFilter={(d, v) => handleFilterPatch({ crossDim: d, crossVal: v })}
          />
        </div>
      )}

      {/* WIDGET CUSTOMIZER MODAL (Persisted to SQLite DB) */}
      {isWidgetsModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsWidgetsModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-[#072640]">Настройка моего дашборда</h3>
              <button
                type="button"
                onClick={() => setIsWidgetsModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Отметьте виджеты, которые нужно показывать. Также сохранятся выбранные сейчас экран по умолчанию, тип графика и фильтры.
            </p>

            <div className="space-y-2 text-xs">
              {Object.entries(WIDGET_LABELS).map(([k, label]) => (
                <label
                  key={k}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer"
                >
                  <span className="font-semibold text-slate-700">{label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(visibleWidgets[k])}
                    onChange={(e) => setVisibleWidgets((prev) => ({ ...prev, [k]: e.target.checked }))}
                    className="rounded border-slate-300"
                  />
                </label>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsWidgetsModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Отмена
              </button>
              <button
                type="button"
                disabled={savingPrefs}
                onClick={handleSavePreferences}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0b3d66] text-white text-xs font-bold cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                {savingPrefs ? 'Сохранение...' : 'Сохранить как мой дашборд'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
