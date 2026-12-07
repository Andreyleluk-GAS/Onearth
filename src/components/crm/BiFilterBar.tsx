import React from 'react';
import {
  Calendar,
  ExternalLink,
  Filter,
  Globe,
  RefreshCw,
  Shield,
  SlidersHorizontal,
  X,
} from 'lucide-react';

export interface BiFilterState {
  source: 'metrika' | 'live';
  date1: string;
  date2: string;
  preset: string;
  compare: boolean;
  noRobots: boolean;
  ruCisOnly: boolean;
  channel: string;
  device: string;
  section: string;
  crossDim: string;
  crossVal: string;
}

interface Props {
  state: BiFilterState;
  onChange: (patch: Partial<BiFilterState>) => void;
  onRefresh: () => void;
  onOpenWidgetsModal: () => void;
  loading: boolean;
  onlineNow: number;
  counterId: number;
  lastUpdated?: string;
}

const isoDate = (d: Date) => d.toISOString().slice(0, 10);

export function getPresetRange(preset: string): { date1: string; date2: string } {
  const now = new Date();
  const today = isoDate(now);
  if (preset === 'today') return { date1: today, date2: today };
  if (preset === 'yesterday') {
    const y = new Date(now);
    y.setDate(now.getDate() - 1);
    const ys = isoDate(y);
    return { date1: ys, date2: ys };
  }
  if (preset === 'this_month') {
    const first = new Date(now.getFullYear(), now.getMonth(), 1);
    return { date1: isoDate(first), date2: today };
  }
  if (preset === 'prev_month') {
    const first = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const last = new Date(now.getFullYear(), now.getMonth(), 0);
    return { date1: isoDate(first), date2: isoDate(last) };
  }
  const daysMap: Record<string, number> = { '7d': 6, '14d': 13, '30d': 29, '90d': 89, '365d': 364 };
  const diff = daysMap[preset] ?? 29;
  const start = new Date(now);
  start.setDate(now.getDate() - diff);
  return { date1: isoDate(start), date2: today };
}

export const BiFilterBar: React.FC<Props> = ({
  state,
  onChange,
  onRefresh,
  onOpenWidgetsModal,
  loading,
  onlineNow,
  counterId,
  lastUpdated,
}) => {
  const applyPreset = (p: string) => {
    const r = getPresetRange(p);
    onChange({ preset: p, date1: r.date1, date2: r.date2 });
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 space-y-3.5">
      {/* Row 1: Source + Title + Online + Quick Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Source Toggle */}
          <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-bold">
            <button
              type="button"
              onClick={() => onChange({ source: 'metrika', crossDim: '', crossVal: '' })}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                state.source === 'metrika' ? 'bg-[#0b3d66] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Яндекс.Метрика + Заявки БД
            </button>
            <button
              type="button"
              onClick={() => onChange({ source: 'live', crossDim: '', crossVal: '' })}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                state.source === 'live' ? 'bg-[#0b3d66] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Live-трекер VPS
            </button>
          </div>

          <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold px-2.5 py-1 rounded-full">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            Онлайн: {onlineNow}
          </span>

          {lastUpdated && (
            <span className="text-[11px] text-slate-400 hidden sm:inline">Обновлено: {lastUpdated}</span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {counterId > 0 && (
            <a
              href={`https://metrika.yandex.ru/dashboard?id=${counterId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold"
            >
              Метрика #{counterId} <ExternalLink className="w-3 h-3" />
            </a>
          )}
          <button
            type="button"
            onClick={onOpenWidgetsModal}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 text-xs font-bold cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" /> Виджеты
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0b3d66] hover:bg-navy-dark text-white text-xs font-bold cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Обновить
          </button>
        </div>
      </div>

      {/* Row 2: Date Presets + Custom Calendar + Compare Toggle */}
      <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100 text-xs">
        <div className="inline-flex items-center gap-1 text-slate-500 font-bold mr-1">
          <Calendar className="w-3.5 h-3.5 text-[#0b3d66]" /> Период:
        </div>

        <div className="flex flex-wrap gap-1">
          {(
            [
              ['today', 'Сегодня'],
              ['yesterday', 'Вчера'],
              ['7d', '7 дн'],
              ['14d', '14 дн'],
              ['30d', '30 дн'],
              ['90d', '90 дн'],
              ['this_month', 'Этот мес.'],
              ['prev_month', 'Прошл. мес.'],
              ['365d', 'Год'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => applyPreset(id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                state.preset === id
                  ? 'bg-[#0b3d66] text-white border-[#0b3d66]'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 ml-auto flex-wrap">
          <input
            type="date"
            value={state.date1}
            onChange={(e) => onChange({ preset: 'custom', date1: e.target.value })}
            className="px-2 py-1 text-[11px] font-mono border border-slate-300 rounded-lg bg-slate-50"
          />
          <span className="text-slate-400">—</span>
          <input
            type="date"
            value={state.date2}
            onChange={(e) => onChange({ preset: 'custom', date2: e.target.value })}
            className="px-2 py-1 text-[11px] font-mono border border-slate-300 rounded-lg bg-slate-50"
          />
          <label className="inline-flex items-center gap-1.5 ml-2 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-bold text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={state.compare}
              onChange={(e) => onChange({ compare: e.target.checked })}
              className="rounded border-slate-300"
            />
            Сравнить с прошлым
          </label>
        </div>
      </div>

      {/* Row 3: Business Segment Filters */}
      <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100 text-[11px]">
        <span className="inline-flex items-center gap-1 text-slate-500 font-bold">
          <Filter className="w-3.5 h-3.5 text-[#0b3d66]" /> Сегмент:
        </span>

        <button
          type="button"
          onClick={() => onChange({ noRobots: !state.noRobots })}
          title="Строгий ML-фильтр Метрики (ym:s:isRobot=='No'). По умолчанию уже работает стандартный антибот счётчика без 10-пользовательского порога скрытия мелких строк."
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold border cursor-pointer transition-all ${
            state.noRobots
              ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
              : 'bg-slate-50 text-slate-500 border-slate-200'
          }`}
        >
          <Shield className="w-3 h-3" /> Без роботов (строго)
        </button>

        <button
          type="button"
          onClick={() => onChange({ ruCisOnly: !state.ruCisOnly })}
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold border cursor-pointer transition-all ${
            state.ruCisOnly
              ? 'bg-[#0b3d66] text-white border-[#0b3d66]'
              : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
          }`}
        >
          <Globe className="w-3 h-3" /> Только РФ и СНГ
        </button>

        <select
          value={state.channel}
          onChange={(e) => onChange({ channel: e.target.value })}
          className="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 font-semibold text-slate-700"
        >
          <option value="all">Канал: Все</option>
          <option value="organic">Поиск (SEO)</option>
          <option value="direct">Прямые заходы</option>
          <option value="ad">Реклама (Директ)</option>
          <option value="referral">Переходы по ссылкам</option>
          <option value="social">Соцсети / Мессенджеры</option>
        </select>

        <select
          value={state.device}
          onChange={(e) => onChange({ device: e.target.value })}
          className="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 font-semibold text-slate-700"
        >
          <option value="all">Устройства: Все</option>
          <option value="desktop">Только Десктоп (ПК)</option>
          <option value="mobile">Только Мобильные</option>
        </select>

        <select
          value={state.section}
          onChange={(e) => onChange({ section: e.target.value })}
          className="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 font-semibold text-slate-700"
        >
          <option value="all">Раздел: Весь сайт</option>
          <option value="katalog">Весь каталог</option>
          <option value="dry">Сухие трансформаторы</option>
          <option value="oil">Масляные 35 кВ</option>
          <option value="cad">Онлайн-расчёт / 3D CAD</option>
          <option value="potz">Конфигуратор по ТЗ</option>
          <option value="kontakty">Контакты</option>
        </select>

        {state.crossDim && state.crossVal && (
          <span className="inline-flex items-center gap-1.5 bg-amber-100 text-amber-950 border border-amber-300 px-2.5 py-1 rounded-lg font-extrabold">
            <span>
              Фильтр: {state.crossVal}
            </span>
            <button
              type="button"
              onClick={() => onChange({ crossDim: '', crossVal: '' })}
              className="hover:text-rose-700 cursor-pointer"
              title="Сбросить кросс-фильтр"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </span>
        )}
      </div>
    </div>
  );
};
