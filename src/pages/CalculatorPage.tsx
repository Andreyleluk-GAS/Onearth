import React, { useState, useMemo } from 'react';
import {
  Zap,
  Sliders,
  ChevronRight,
  ShieldCheck,
  Download,
  Activity,
  Layers,
  Sparkles,
  BookOpen,
  HelpCircle,
  Factory,
  CheckCircle2,
  Phone,
  FileText,
} from 'lucide-react';
import {
  TransformerCalculationInput,
  calculateTransformer,
} from '../services/transformerCalculator';
import { TransformerControls } from '../components/calculator/TransformerControls';
import { TransformerBlueprintSvg } from '../components/calculator/TransformerBlueprintSvg';
import { TransformerSpecificationTable } from '../components/calculator/TransformerSpecificationTable';
import { TransformerCostCard } from '../components/calculator/TransformerCostCard';
import { TransformerNormativeInspector } from '../components/calculator/TransformerNormativeInspector';
import { TransformerEngineeringReportModal } from '../components/calculator/TransformerEngineeringReportModal';
import { SpaLink } from '../components/SpaLink';
import { trackMetrikaGoal } from '../services/yandexMetrika';

const POPULAR_MODELS_PRESETS: Array<{
  model: string;
  type: 'oil' | 'dry';
  powerKva: number;
  hv: number;
  lv: number;
  vector: string;
  p0Kw: string;
  pkKw: string;
  ukPct: string;
  massKg: string;
  dimsMm: string;
  cooling: 'ONAN' | 'ONAF';
}> = [
  { model: 'ТМГ-630/10/0,4', type: 'oil', powerKva: 630, hv: 10, lv: 0.4, vector: 'Dyn11', p0Kw: '1,20', pkKw: '7,60', ukPct: '5,5%', massKg: '2 150', dimsMm: '1580×980×1750', cooling: 'ONAN' },
  { model: 'ТМГ-1000/10/0,4', type: 'oil', powerKva: 1000, hv: 10, lv: 0.4, vector: 'Dyn11', p0Kw: '1,65', pkKw: '10,8', ukPct: '5,5%', massKg: '2 980', dimsMm: '1750×1120×1920', cooling: 'ONAN' },
  { model: 'ТМГ-1600/10/0,4', type: 'oil', powerKva: 1600, hv: 10, lv: 0.4, vector: 'Dyn11', p0Kw: '2,35', pkKw: '16,5', ukPct: '6,0%', massKg: '4 150', dimsMm: '1980×1260×2150', cooling: 'ONAN' },
  { model: 'ТМН-2500/35/10,5', type: 'oil', powerKva: 2500, hv: 35, lv: 10.5, vector: 'YNd11', p0Kw: '4,20', pkKw: '23,5', ukPct: '6,5%', massKg: '7 900', dimsMm: '2750×1950×2950', cooling: 'ONAN' },
  { model: 'ТМН-6300/35/10,5', type: 'oil', powerKva: 6300, hv: 35, lv: 10.5, vector: 'YNd11', p0Kw: '8,20', pkKw: '46,5', ukPct: '7,5%', massKg: '15 400', dimsMm: '3550×2450×3450', cooling: 'ONAN' },
  { model: 'ТДН-10000/35/10,5', type: 'oil', powerKva: 10000, hv: 35, lv: 10.5, vector: 'YNd11', p0Kw: '11,5', pkKw: '62,0', ukPct: '7,5%', massKg: '21 800', dimsMm: '4100×2850×3850', cooling: 'ONAF' },
  { model: 'ТДН-16000/110/10,5', type: 'oil', powerKva: 16000, hv: 110, lv: 10.5, vector: 'YNd11', p0Kw: '18,5', pkKw: '85,0', ukPct: '10,5%', massKg: '36 500', dimsMm: '5200×3600×4950', cooling: 'ONAF' },
  { model: 'ТДН-25000/110/10,5', type: 'oil', powerKva: 25000, hv: 110, lv: 10.5, vector: 'YNd11', p0Kw: '26,0', pkKw: '120,0', ukPct: '10,5%', massKg: '48 000', dimsMm: '5800×4100×5350', cooling: 'ONAF' },
  { model: 'ТСЛ-1000/10/0,4 (Сухой)', type: 'dry', powerKva: 1000, hv: 10, lv: 0.4, vector: 'Dyn11', p0Kw: '1,95', pkKw: '9,80', ukPct: '6,0%', massKg: '2 650', dimsMm: '1650×1020×1820', cooling: 'ONAN' },
  { model: 'ТСЛ-1600/10/0,4 (Сухой)', type: 'dry', powerKva: 1600, hv: 10, lv: 0.4, vector: 'Dyn11', p0Kw: '2,65', pkKw: '13,5', ukPct: '6,0%', massKg: '3 780', dimsMm: '1880×1150×2050', cooling: 'ONAN' },
  { model: 'ТСЛ-2500/10/0,4 (Сухой)', type: 'dry', powerKva: 2500, hv: 10, lv: 0.4, vector: 'Dyn11', p0Kw: '3,90', pkKw: '19,8', ukPct: '6,0%', massKg: '5 450', dimsMm: '2150×1280×2280', cooling: 'ONAN' },
];

interface Props {
  onNavigate: (path: string) => void;
  onOpenQuoteModal: (categorySlug?: string, power?: string) => void;
}

export const CalculatorPage: React.FC<Props> = ({
  onNavigate,
  onOpenQuoteModal,
}) => {
  // Начальное состояние расчета (по умолчанию ТМН-6300/35/10.5 кВ, медь)
  const [input, setInput] = useState<TransformerCalculationInput>({
    type: 'oil',
    powerKva: 6300,
    voltageHvKv: 35,
    voltageLvKv: 10.5,
    frequencyHz: 50,
    windingMaterial: 'Cu',
    oilCoolingType: 'ONAN',
    vectorGroup: 'YNd11',
    projectName: 'ТМН-6300/35/10.5',
  });

  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  // Расчет результата (мемоизирован для быстродействия)
  const result = useMemo(() => {
    return calculateTransformer(input);
  }, [input]);

  const handleOpenModal = () => {
    trackMetrikaGoal('calculator_quote_click', {
      power: input.powerKva,
      type: input.type,
      hv: input.voltageHvKv,
    });
    const catSlug = input.type === 'oil' ? 'maslyanye-35kv' : 'suhie-litaya-10kv';
    onOpenQuoteModal(catSlug, `${input.powerKva} кВА`);
  };

  const handleNavigateToTz = () => {
    trackMetrikaGoal('calculator_to_tz_click', {
      power: input.powerKva,
    });
    onNavigate('/po-tz');
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Хлебные крошки */}
        <nav aria-label="Хлебные крошки" className="flex items-center gap-2 text-xs text-slate-500">
          <SpaLink
            to="/"
            onNavigate={onNavigate}
            className="hover:text-[#0b3d66] transition-colors cursor-pointer"
          >
            Главная
          </SpaLink>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-slate-800 font-semibold">
            Онлайн-расчет силовых трансформаторов и чертежи ЕСКД
          </span>
        </nav>

        {/* Заголовок страницы (Hero) */}
        <div className="bg-gradient-to-br from-[#072640] via-[#0b3d66] to-[#0a3558] rounded-3xl p-6 sm:p-10 text-white shadow-xl relative overflow-hidden border border-[#0b3d66]/40">
          {/* Инженерная схема силового трансформатора в виде аккуратной подложки */}
          <div className="absolute right-0 top-0 bottom-0 w-full sm:w-[65%] lg:w-[50%] xl:w-[46%] pointer-events-none overflow-hidden select-none flex items-center justify-end">
            <picture className="w-full h-full flex items-center justify-end">
              <source srcSet="/images/industrial-transformer-blueprint-hero.webp" type="image/webp" />
              <img
                src="/images/industrial-transformer-blueprint-hero.png"
                alt="Промышленный трансформатор в инженерной схеме"
                className="w-full h-full object-cover sm:object-contain object-right opacity-25 sm:opacity-75 lg:opacity-95 [mask-image:linear-gradient(to_left,rgba(0,0,0,1)_60%,rgba(0,0,0,0)_100%)] [-webkit-mask-image:linear-gradient(to_left,rgba(0,0,0,1)_60%,rgba(0,0,0,0)_100%)]"
                loading="eager"
              />
            </picture>
            <div className="absolute inset-0 bg-gradient-to-r from-[#072640]/80 via-transparent to-transparent sm:hidden pointer-events-none" />
          </div>

          <div className="relative z-10 max-w-2xl xl:max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 bg-[#e6a417]/20 border border-[#e6a417]/40 text-[#e6a417] px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              Инженерная САПР-система завода
            </div>

            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black text-white leading-tight [text-wrap:balance]">
              Онлайн-расчет силовых трансформаторов и чертежи ЕСКД
            </h1>

            <p className="text-sm sm:text-base text-slate-200 leading-relaxed [text-wrap:pretty]">
              Мгновенный предварительный расчет электромагнитных параметров, подбор охлаждения, расчет массы и генерация векторного чертежа <strong>AutoCAD (DXF)</strong>. Рассчитываем как типовые серии (ТМ, ТМГ, ТМН, ТДНС, ТСЛ), так и <strong>любые нестандартные мощности</strong> (например: 7200 кВА, 1850 кВА, 3150 кВА).
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-slate-300">
              <span className="flex items-center gap-1.5 whitespace-nowrap">
                <CheckCircle2 className="w-4 h-4 text-[#e6a417]" />
                ГОСТ Р 52719-2007 и МЭК 60076
              </span>
              <span className="flex items-center gap-1.5 whitespace-nowrap">
                <CheckCircle2 className="w-4 h-4 text-[#e6a417]" />
                Чертеж DXF, PDF и 3D STEP
              </span>
              <span className="flex items-center gap-1.5 whitespace-nowrap">
                <CheckCircle2 className="w-4 h-4 text-[#e6a417]" />
                Прямая поставка FCA Маньчжурия
              </span>
            </div>
          </div>
        </div>

        {/* 1. Конфигуратор параметров и Карточка ориентировочной стоимости */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Левая колонка: Просторное параметрическое управление (8 колонок из 12) */}
          <div className="lg:col-span-7 xl:col-span-8 space-y-4">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-[#0b3d66]" />
              <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                Параметры и конфигурация трансформатора
              </h2>
            </div>

            <TransformerControls
              input={input}
              onChange={setInput}
              warnings={result.warnings}
              recommendations={result.recommendations}
              feasibility={result.feasibility}
            />
          </div>

          {/* Правая колонка: Карточка ориентировочной стоимости (4 колонки из 12) */}
          <div className="lg:col-span-5 xl:col-span-4 space-y-4 lg:sticky lg:top-24">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-[#e6a417]" />
              <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                Расчетная стоимость и КП
              </h2>
            </div>

            <TransformerCostCard
              result={result}
              onOpenQuoteModal={handleOpenModal}
            />
          </div>
        </section>

        {/* 2. Центральный инженерный чертеж изделия (ГОСТ 2.301 / САПР ЕСКД) на полную ширину */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-[#e6a417]" />
              <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                Инженерный габаритный чертеж изделия (ГОСТ 2.301-68 / САПР ЕСКД)
              </h2>
            </div>
            <span className="text-xs text-slate-500 font-medium">
              3 ортогональные проекции • Штамп завода • Выгрузка в AutoCAD (DXF), PDF и 3D STEP
            </span>
          </div>

          <TransformerBlueprintSvg
            result={result}
            onOpenQuoteModal={handleOpenModal}
          />
        </section>

        {/* 3. Сводная инженерная спецификация и результаты CAD/CAE солверов */}
        <section className="space-y-4">
          <TransformerSpecificationTable
            result={result}
            onNavigateToTz={handleNavigateToTz}
            onOpenReportModal={() => setIsReportModalOpen(true)}
          />
        </section>

        {/* 4. Нормативно-управляемый CAD/CAE контроль (Аудит по НД РФ 2026) */}
        <section className="space-y-4">
          <TransformerNormativeInspector
            result={result}
            onOpenReportModal={() => setIsReportModalOpen(true)}
          />
        </section>

        {/* Модальное окно расчетной записки */}
        <TransformerEngineeringReportModal
          result={result}
          isOpen={isReportModalOpen}
          onClose={() => setIsReportModalOpen(false)}
        />

        {/* SEO и Инженерно-технический блок */}
        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200 shadow-sm space-y-8">
          <div className="border-b border-slate-200 pb-5">
            <div className="inline-flex items-center gap-2 text-[#0b3d66] text-xs font-bold uppercase tracking-wider mb-2">
              <BookOpen className="w-4 h-4" />
              Инженерная справка и стандарты проектирования
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900">
              Методология инженерного расчета силовых трансформаторов
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-sm text-slate-700 leading-relaxed">
            <div className="space-y-4">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#0b3d66]" />
                1. Расчет нетиповых мощностей (7200, 1850, 3150 кВА)
              </h3>
              <p>
                В распределительных сетях РФ традиционно применяется дискретная линейка номинальных мощностей ГОСТ: 1000, 1600, 2500, 4000, 6300, 10000, 16000 кВА. При необходимости запитать технологическую установку мощностью, например, 6800–7200 кВА, проектировщикам часто приходится закладывать агрегат на 10 000 кВА, что ведет к переплате 30–40% за избыточную массу и увеличенные потери холостого хода.
              </p>
              <p>
                Завод <strong>Hubei Onearth Trading Co., Ltd.</strong> проектирует и производит силовые трансформаторы под точную мощность заказчика без наценки за нестандартность. Диаметр стержня магнитопровода рассчитывается по формуле Тихомирова:
              </p>
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 font-mono text-xs text-[#0b3d66]">
                Dc = kd × (S_фазы)^0.25 × (50 / f)^0.25 (мм)
              </div>
              <p>
                Это гарантирует минимальные потери в стали, оптимальную геометрию окна магнитопровода и точное соответствие тепловому балансу.
              </p>
            </div>

            <div className="space-y-4">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#0b3d66]" />
                2. Сравнение материалов обмоток: Медь (Cu) vs Алюминий (Al)
              </h3>
              <p>
                Выбор материала обмоток оказывает прямое влияние на габариты бака, массу оборудования и суммарные затраты за жизненный цикл (TCO):
              </p>
              <ul className="space-y-2 list-disc pl-5">
                <li>
                  <strong>Медные обмотки (Cu)</strong>: удельная электропроводность выше, плотность тока в обмотках выше (до 2.5–3.2 А/мм²), что позволяет уменьшить диаметр катушек, объем бака и массу трансформаторного масла на 18–25%.
                </li>
                <li>
                  <strong>Алюминиевые обмотки (Al)</strong>: первоначальная стоимость агрегата ниже на 15–22%, однако за счет большего сечения проводника габариты бака и потери короткого замыкания (Pк) возрастают на 12–15%.
                </li>
              </ul>
              <p>
                В калькуляторе вы можете в один клик переключить материал обмотки и мгновенно увидеть точную разницу в массе меди/алюминия и объеме масла.
              </p>
            </div>
          </div>

          <div className="h-px bg-slate-200" />

          {/* Справочная таблица типовых моделей с загрузкой в расчёт в 1 клик */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Типовые модели силовых трансформаторов (ГОСТ 52719-2007) — быстрая загрузка в расчёт
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Нажмите «Загрузить в САПР», чтобы мгновенно построить чертёж DXF / 3D STEP и проверить точные параметры
                </p>
              </div>
              <SpaLink
                to="/katalog/"
                onNavigate={onNavigate}
                className="text-xs font-bold text-[#0b3d66] hover:underline"
              >
                Перейти в полный каталог 10–35 кВ →
              </SpaLink>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-2xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 uppercase text-[10px] font-bold border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">Модель</th>
                    <th className="py-2.5 px-3">Напряжение, кВ</th>
                    <th className="py-2.5 px-3">Схема</th>
                    <th className="py-2.5 px-3">P₀ / Pк, кВт</th>
                    <th className="py-2.5 px-3">uк%</th>
                    <th className="py-2.5 px-3">Габариты L×B×H, мм</th>
                    <th className="py-2.5 px-3">Масса, кг</th>
                    <th className="py-2.5 px-3 text-right">Действие</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {POPULAR_MODELS_PRESETS.map((m) => (
                    <tr key={m.model} className="hover:bg-blue-50/40 transition-colors">
                      <td className="py-2.5 px-3 font-bold text-[#0b3d66] whitespace-nowrap">{m.model}</td>
                      <td className="py-2.5 px-3 font-mono">{m.hv} / {m.lv}</td>
                      <td className="py-2.5 px-3 font-mono">{m.vector}</td>
                      <td className="py-2.5 px-3 font-mono">{m.p0Kw} / {m.pkKw}</td>
                      <td className="py-2.5 px-3 font-mono">{m.ukPct}</td>
                      <td className="py-2.5 px-3 font-mono text-slate-600">{m.dimsMm}</td>
                      <td className="py-2.5 px-3 font-mono">{m.massKg}</td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setInput((prev) => ({
                              ...prev,
                              type: m.type,
                              powerKva: m.powerKva,
                              voltageHvKv: m.hv,
                              voltageLvKv: m.lv,
                              oilCoolingType: m.cooling,
                              vectorGroup: m.vector as any,
                              projectName: m.model,
                            }));
                            window.scrollTo({ top: 180, behavior: 'smooth' });
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[#0b3d66] hover:bg-[#072640] text-white font-bold text-[11px] cursor-pointer whitespace-nowrap"
                        >
                          Загрузить в САПР
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="h-px bg-slate-200" />

          {/* Блок часто задаваемых вопросов (FAQ) */}
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-[#e6a417]" />
              Часто задаваемые вопросы по онлайн-расчёту и чертежам ЕСКД
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-1.5">
                <span className="font-bold text-slate-900 block">
                  Бесплатен ли онлайн-калькулятор и скачивание чертежей DXF / STEP?
                </span>
                <p className="text-slate-600 leading-relaxed">
                  Да, инженерный онлайн-калькулятор силовых трансформаторов полностью открыт без регистрации: вы можете бесплатно рассчитывать любые мощности от 100 до 63 000 кВА и скачивать габаритные чертежи AutoCAD DXF, PDF и 3D-модели STEP (AP214).
                </p>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-1.5">
                <span className="font-bold text-slate-900 block">
                  Как открыть скачанный файл чертежа .DXF и 3D-модель .STEP?
                </span>
                <p className="text-slate-600 leading-relaxed">
                  2D-чертёж генерируется в формате AutoCAD DXF с разделением по слоям (TANK, RADIATORS, BUSHINGS, DIMENSIONS) и открывается в AutoCAD, nanoCAD, КОМПАС-3D и BricsCAD. 3D-модель STEP (ISO 10303-21 AP214) строится на ядре Open CASCADE и импортируется в КОМПАС-3D, SolidWorks, Inventor и Revit.
                </p>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-1.5">
                <span className="font-bold text-slate-900 block">
                  Насколько точен предварительный расчёт массы, потерь и габаритов?
                </span>
                <p className="text-slate-600 leading-relaxed">
                  Математическая модель откалибрована по заводским базам данных Hubei Onearth и требованиям ГОСТ Р 52719-2007, ГОСТ 11677-85 и МЭК 60076. Погрешность по габаритным размерам и массе не превышает 3–5%, чего достаточно для стадии «Проект» (П), компоновки КТП/БКТП и расчёта фундаментов.
                </p>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-1.5">
                <span className="font-bold text-slate-900 block">
                  Поддерживается ли расчёт нестандартных мощностей (1850, 3150, 7200 кВА)?
                </span>
                <p className="text-slate-600 leading-relaxed">
                  Да. Вы можете ввести любую произвольную мощность от 100 до 63 000 кВА и нестандартные классы напряжения — система пересчитает магнитопровод, обмотки (Cu/Al), радиаторы охлаждения, катки ГОСТ 11677 и построит уникальный чертёж без привязки к шаблонным заготовкам.
                </p>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-1.5">
                <span className="font-bold text-slate-900 block">
                  Можно ли рассчитать и заказать трансформатор с РПН (Huaming / MR) или ПБВ?
                </span>
                <p className="text-slate-600 leading-relaxed">
                  Да, калькулятор учитывает исполнение с ПБВ (±2×2,5%) и РПН под нагрузкой (Huaming или Maschinenfabrik Reinhausen ±4×2,5% / ±6×1,5% / ±9×1,78%), автоматически корректируя габариты бака, расширителя и массу масла.
                </p>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-1.5">
                <span className="font-bold text-slate-900 block">
                  Рассчитывает ли система системы охлаждения ONAN (М) и ONAF (Д)?
                </span>
                <p className="text-slate-600 leading-relaxed">
                  Да, для масляных трансформаторов рассчитывается тепловой баланс, число панельных радиаторов и принудительное дутьё вентиляторами (ONAF / Д) с резервированием N+1, а для сухих трансформаторов ТСЛ — естественное (AN) и принудительное (AF) охлаждение.
                </p>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-1.5">
                <span className="font-bold text-slate-900 block">
                  Какие нормативные стандарты РФ и ЕСКД проверяются при расчёте?
                </span>
                <p className="text-slate-600 leading-relaxed">
                  Встроенный нормативный инспектор проверяет соответствие ГОСТ Р 52719-2007, ГОСТ 11677-85 (колея и катки), ГОСТ 30830-2002 (МЭК 60076-1), ГОСТ 1516.3-96, ГОСТ 10693-81 (вводы), ПУЭ 7 и оформляет лист по ЕСКД ГОСТ 2.104 / ГОСТ 2.301.
                </p>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-1.5">
                <span className="font-bold text-slate-900 block">
                  Каков срок поставки рассчитанного трансформатора из Китая (FCA)?
                </span>
                <p className="text-slate-600 leading-relaxed">
                  Срок заводского производства — от 45 до 75 дней. Поставка на базисе FCA Маньчжурия (Инкотермс 2020) с протоколами приёмо-сдаточных испытаний FAT, паспортом на русском языке и сертификатами ТР ТС 004/2011 и 020/2011.
                </p>
              </div>
            </div>

            {/* Перелинковка на ключевые разделы */}
            <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-500 font-bold mr-1">Смотрите также:</span>
              <SpaLink to="/katalog/maslyanye-35kv/" onNavigate={onNavigate} className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 text-[#0b3d66] font-semibold">
                Масляные трансформаторы 35 кВ (РПН)
              </SpaLink>
              <SpaLink to="/katalog/suhie-litaya-10kv/" onNavigate={onNavigate} className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 text-[#0b3d66] font-semibold">
                Сухие литые трансформаторы 10 кВ
              </SpaLink>
              <SpaLink to="/katalog/suhie-litaya-10kv-pp/" onNavigate={onNavigate} className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 text-[#0b3d66] font-semibold">
                Энергоэффективные ECO (пониж. потери)
              </SpaLink>
              <SpaLink to="/po-tz/" onNavigate={onNavigate} className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 text-[#0b3d66] font-semibold">
                Изготовление по ТЗ и опросному листу
              </SpaLink>
              <SpaLink to="/postavka/" onNavigate={onNavigate} className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 text-[#0b3d66] font-semibold">
                Условия поставки FCA Маньчжурия
              </SpaLink>
            </div>
          </div>
        </div>

        {/* Нижний призыв к действию (CTA) */}
        <div className="bg-gradient-to-r from-[#072640] via-[#0b3d66] to-[#0a3558] rounded-3xl p-6 sm:p-10 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl border border-[#0b3d66]/40">
          <div className="space-y-2 text-center md:text-left">
            <h3 className="text-xl sm:text-2xl font-black">
              Нужна официальная проектная документация завода?
            </h3>
            <p className="text-sm text-slate-300 max-w-xl">
              Отправьте параметры вашего расчета инженерам Hubei Onearth Trading — мы предоставим официальное ТКП, протоколы типовых испытаний и габаритный чертеж со штампом в течение 2 часов.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleOpenModal}
              className="px-6 py-3.5 bg-[#e6a417] hover:bg-[#d49512] text-[#072640] font-black rounded-xl text-sm shadow-lg transition-transform transform hover:-translate-y-0.5 whitespace-nowrap cursor-pointer"
            >
              Запросить ТКП завода
            </button>
            <a
              href="tel:+73432269889"
              className="px-5 py-3.5 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl text-sm transition-colors flex items-center gap-2"
            >
              <Phone className="w-4 h-4 text-[#e6a417]" />
              Консультация инженера
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
