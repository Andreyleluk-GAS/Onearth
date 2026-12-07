import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Flame,
  Info,
  Layers,
  MapPin,
  Sparkles,
  Target,
} from 'lucide-react';
import {
  BiGoalsResponse,
  BiHeatmapResponse,
  BiOverviewResponse,
} from '../../services/crmApi';

const formatDur = (sec: number) => {
  if (!sec) return '—';
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m}м ${s}с` : `${s} с`;
};

const GROUP_BADGE: Record<string, string> = {
  Сухие: 'bg-sky-100 text-sky-900',
  Масляные: 'bg-amber-100 text-amber-900',
  Спец: 'bg-purple-100 text-purple-900',
  Инжиниринг: 'bg-emerald-100 text-emerald-900',
  Коммерция: 'bg-slate-100 text-slate-700',
};

/* 1. B2B Insights Card */
export const BiInsightsCard: React.FC<{
  insights: NonNullable<BiOverviewResponse['insights']>;
}> = ({ insights }) => {
  if (!insights || insights.length === 0) return null;
  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
      <h2 className="text-sm font-extrabold text-[#072640] flex items-center gap-2">
        <Sparkles className="w-4 h-4 text-[#e6a417]" /> Автоматические бизнес-выводы за период
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {insights.map((ins, i) => (
          <div
            key={i}
            className={`p-3.5 rounded-xl border text-xs space-y-1 ${
              ins.tone === 'good'
                ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                : ins.tone === 'warn'
                  ? 'bg-amber-50/80 border-amber-200 text-amber-950'
                  : 'bg-sky-50/70 border-sky-200 text-sky-950'
            }`}
          >
            <div className="font-extrabold flex items-center gap-1.5">
              {ins.tone === 'good' ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              ) : ins.tone === 'warn' ? (
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              ) : (
                <Info className="w-3.5 h-3.5 text-sky-600 shrink-0" />
              )}
              <span>{ins.title}</span>
            </div>
            <p className="text-[11px] opacity-85 leading-relaxed">{ins.text}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

/* 2. B2B Transformer Demand Matrix */
export const BiProductMatrixCard: React.FC<{
  items: NonNullable<BiOverviewResponse['productMatrix']>;
  onSelectPath?: (path: string) => void;
}> = ({ items, onSelectPath }) => {
  const maxViews = Math.max(1, ...items.map((x) => x.views));
  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-extrabold text-[#072640] flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#0b3d66]" /> Матрица спроса по линейкам трансформаторов и сервисам
          </h2>
          <p className="text-[11px] text-slate-500">
            Объединение просмотров страниц (Метрика) с реальными заявками клиентов из БД SQLite
          </p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="text-left text-[11px] text-slate-400 border-b border-slate-100">
              <th className="py-2 pr-3">Направление / Линейка</th>
              <th className="py-2 px-2">Группа</th>
              <th className="py-2 px-2 text-right">Просмотры</th>
              <th className="py-2 px-2 text-right">Уник.</th>
              <th className="py-2 px-2 text-right">Ср. время</th>
              <th className="py-2 px-2 text-right">Отказы</th>
              <th className="py-2 pl-2 text-right">Заявки БД</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((row) => (
              <tr
                key={row.id}
                onClick={() => onSelectPath?.(row.path)}
                className="hover:bg-slate-50 cursor-pointer"
              >
                <td className="py-2.5 pr-3">
                  <div className="font-bold text-[#072640]">{row.name}</div>
                  <div className="w-40 h-1 bg-slate-100 rounded-full mt-1 overflow-hidden">
                    <div
                      className="h-full bg-[#0b3d66] rounded-full"
                      style={{ width: `${Math.min(100, (row.views / maxViews) * 100)}%` }}
                    />
                  </div>
                </td>
                <td className="py-2.5 px-2">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${GROUP_BADGE[row.group] || 'bg-slate-100'}`}>
                    {row.group}
                  </span>
                </td>
                <td className="py-2.5 px-2 text-right font-mono font-bold text-slate-800">{row.views}</td>
                <td className="py-2.5 px-2 text-right font-mono text-slate-600">{row.uniqueUsers}</td>
                <td className="py-2.5 px-2 text-right font-mono text-slate-600">{formatDur(row.avgTimeSec)}</td>
                <td className="py-2.5 px-2 text-right font-mono text-slate-500">
                  {row.bounceRatePct > 0 ? `${row.bounceRatePct}%` : '—'}
                </td>
                <td className="py-2.5 pl-2 text-right">
                  {row.leads > 0 ? (
                    <span className="bg-emerald-100 text-emerald-800 font-black px-2 py-0.5 rounded-full">
                      {row.leads}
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
    </div>
  );
};

/* 3. 7x24 Activity Heatmap */
export const BiHeatmapCard: React.FC<{ data: BiHeatmapResponse | null }> = ({ data }) => {
  if (!data) return null;
  const maxV = Math.max(1, data.maxValue);
  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-extrabold text-[#072640] flex items-center gap-2">
            <Flame className="w-4 h-4 text-[#e6a417]" /> Тепловая карта активности (День недели × Час)
          </h2>
          <p className="text-[11px] text-slate-500">
            Когда закупщики и инженеры реально посещают сайт (для планирования Директа и работы менеджеров)
          </p>
        </div>
        <span className="text-xs font-bold bg-amber-50 text-amber-900 border border-amber-200 px-3 py-1 rounded-xl inline-flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5" /> Пик: {data.peakLabel}
        </span>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[600px]">
          <div className="grid grid-cols-[36px_repeat(24,minmax(0,1fr))] gap-1 text-[9px] text-slate-400 font-mono mb-1">
            <div />
            {Array.from({ length: 24 }, (_, h) => (
              <div key={h} className="text-center">
                {h % 2 === 0 ? `${h}` : ''}
              </div>
            ))}
          </div>
          {data.days.map((day, di) => (
            <div key={day} className="grid grid-cols-[36px_repeat(24,minmax(0,1fr))] gap-1 mb-1 items-center">
              <div className="text-[11px] font-bold text-slate-600">{day}</div>
              {data.grid[di].map((val, hi) => {
                const ratio = val / maxV;
                const bg =
                  val === 0
                    ? 'bg-slate-100'
                    : ratio < 0.25
                      ? 'bg-sky-200'
                      : ratio < 0.55
                        ? 'bg-sky-500'
                        : ratio < 0.8
                          ? 'bg-[#0b3d66]'
                          : 'bg-[#e6a417]';
                return (
                  <div
                    key={hi}
                    title={`${day} ${String(hi).padStart(2, '0')}:00 — визитов: ${val}`}
                    className={`h-5 rounded-sm ${bg} flex items-center justify-center text-[9px] font-bold ${
                      ratio >= 0.55 && ratio < 0.8 ? 'text-white' : 'text-slate-800'
                    }`}
                  >
                    {val > 0 ? val : ''}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* 4. Funnel + Top Cities + Metrika Goals */
export const BiFunnelAndCities: React.FC<{
  funnel: NonNullable<BiOverviewResponse['funnel']>;
  cities: NonNullable<BiOverviewResponse['topCities']>;
  onSelectCity?: (city: string) => void;
}> = ({ funnel, cities, onSelectCity }) => (
  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
    {/* Funnel */}
    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
      <div>
        <h2 className="text-sm font-extrabold text-[#072640] flex items-center gap-2">
          <Target className="w-4 h-4 text-emerald-600" /> Сквозная воронка конверсии (Метрика → Заявки БД)
        </h2>
        <p className="text-[11px] text-slate-500">Путь B2B-клиента от захода до реального обращения</p>
      </div>
      <div className="space-y-3.5">
        {funnel.map((st, i) => (
          <div key={st.stage}>
            <div className="flex justify-between text-xs mb-1">
              <span className="font-semibold text-slate-700">
                {i + 1}. {st.stage}
              </span>
              <span className="font-extrabold text-[#072640]">
                {st.count} <span className="text-[10px] text-slate-400">({st.pct}%)</span>
              </span>
            </div>
            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  i === 0 ? 'bg-[#0b3d66]' : i === 1 ? 'bg-sky-500' : i === 2 ? 'bg-amber-500' : 'bg-emerald-500'
                }`}
                style={{ width: `${Math.min(100, Math.max(st.count > 0 ? 4 : 0, st.pct))}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>

    {/* Top Cities */}
    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
      <div>
        <h2 className="text-sm font-extrabold text-[#072640] flex items-center gap-2">
          <MapPin className="w-4 h-4 text-[#0b3d66]" /> География клиентов (клик — фильтр по городу)
        </h2>
        <p className="text-[11px] text-slate-500">Топ городов за период на русском языке (`lang=ru`)</p>
      </div>
      {cities.length === 0 ? (
        <p className="text-xs text-slate-400 py-4 text-center">Нет географических данных за выбранный сегмент.</p>
      ) : (
        <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
          {cities.map((c) => (
            <button
              key={`${c.city}-${c.country}`}
              type="button"
              onClick={() => onSelectCity?.(c.city)}
              className="w-full text-left p-2 rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-200 transition-all cursor-pointer"
            >
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="font-bold text-slate-800">
                  {c.city} <span className="text-slate-400 font-normal">({c.country})</span>
                </span>
                <span className="font-mono font-bold text-[#0b3d66]">
                  {c.visits} виз. ({c.sharePct}%)
                  {c.leads > 0 && (
                    <span className="ml-2 bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded-full text-[10px]">
                      {c.leads} заяв.
                    </span>
                  )}
                </span>
              </div>
              <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-[#0b3d66] rounded-full" style={{ width: `${c.sharePct}%` }} />
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  </div>
);

/* 5. Metrika Counter Goals Table */
export const BiGoalsCard: React.FC<{ data: BiGoalsResponse | null }> = ({ data }) => {
  if (!data || data.status !== 'connected') return null;
  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
      <h2 className="text-sm font-extrabold text-[#072640] flex items-center gap-2">
        <Target className="w-4 h-4 text-[#e6a417]" /> Цели счётчика Яндекс.Метрики (автозагрузка из API)
      </h2>
      {data.goals.length === 0 ? (
        <p className="text-xs text-slate-400">
          В счётчике Яндекс.Метрики пока не созданы цели (добавьте цели `lead_quote_request`, `lead_tz_submit`, `phone_click`, `email_click` в кабинете Метрики).
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-[11px] text-slate-400 border-b border-slate-100">
                <th className="py-2">Название цели</th>
                <th className="py-2">Тип</th>
                <th className="py-2 text-right">Достижений</th>
                <th className="py-2 text-right">Конверсия</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.goals.map((g) => (
                <tr key={g.id}>
                  <td className="py-2 font-bold text-slate-800">{g.name}</td>
                  <td className="py-2 text-slate-500 font-mono text-[11px]">{g.type}</td>
                  <td className="py-2 text-right font-mono font-extrabold text-[#0b3d66]">{g.reaches}</td>
                  <td className="py-2 text-right font-mono text-emerald-700 font-bold">{g.conversionPct}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
