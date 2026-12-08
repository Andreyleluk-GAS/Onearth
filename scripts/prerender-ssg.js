import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const distDir = path.resolve(rootDir, 'dist');

if (!fs.existsSync(distDir)) {
  console.error('dist directory does not exist. Run vite build first.');
  process.exit(1);
}

const isStaging = process.env.DEPLOY_TARGET === 'staging';
let rawBaseIndexHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf-8');
if (isStaging) {
  if (/<meta\s+name="robots"\s+content=".*?"\s*\/?>/i.test(rawBaseIndexHtml)) {
    rawBaseIndexHtml = rawBaseIndexHtml.replace(
      /<meta\s+name="robots"\s+content=".*?"\s*\/?>/i,
      '<meta name="robots" content="noindex, nofollow" />'
    );
  } else {
    rawBaseIndexHtml = rawBaseIndexHtml.replace(
      '</head>',
      '  <meta name="robots" content="noindex, nofollow" />\n</head>'
    );
  }
  console.log('ℹ️ Set noindex, nofollow meta tag in dist/index.html for STAGING');
}

const SHARED_HEADER_HTML = `
  <header class="bg-white border-b border-slate-200">
    <div class="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-4">
      <a href="/" class="font-black text-[#0b3d66] text-base">Hubei Onearth Trading — Силовые трансформаторы из Китая</a>
      <nav aria-label="Основная навигация" class="flex flex-wrap items-center gap-4 text-sm font-bold text-slate-700">
        <a href="/">Главная</a>
        <a href="/katalog/">Каталог трансформаторов</a>
        <a href="/calculator-tr/">Онлайн-расчёт трансформаторов (САПР DXF / 3D STEP)</a>
        <a href="/po-tz/">Изготовление по ТЗ</a>
        <a href="/postavka/">Поставка FCA Маньчжурия</a>
        <a href="/kontakty/">Контакты</a>
      </nav>
    </div>
  </header>
`;

const SHARED_FOOTER_HTML = `
  <footer class="bg-[#0b3d66] text-white mt-12 py-8 px-4">
    <div class="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
      <div>
        <strong class="block text-sm mb-2">Hubei Onearth Trading Company Limited</strong>
        <p>Прямые поставки силовых сухих и масляных трансформаторов 10, 20, 35 и 110 кВ из Китая на условиях FCA Маньчжурия (Инкотермс 2020). Телефон: <a href="tel:+73432269889">+7 (343) 226-98-89</a>, E-mail: <a href="mailto:info@hubeienergy.ru">info@hubeienergy.ru</a>.</p>
      </div>
      <div>
        <strong class="block text-sm mb-2">Каталог оборудования</strong>
        <ul>
          <li><a href="/katalog/suhie-litaya-10kv/">Сухие трансформаторы с литой изоляцией 10 кВ</a></li>
          <li><a href="/katalog/suhie-litaya-10kv-pp/">Сухие 10 кВ с пониженными потерями (ECO)</a></li>
          <li><a href="/katalog/suhie-litaya-20kv/">Сухие трансформаторы 20 кВ</a></li>
          <li><a href="/katalog/suhie-litaya-35kv/">Сухие трансформаторы 35 кВ</a></li>
          <li><a href="/katalog/suhie-litaya-35kv-pp/">Сухие 35 кВ с пониженными потерями (ECO)</a></li>
          <li><a href="/katalog/suhie-vozdushno-baryernaya-10kv/">Сухие Nomex H-класс 10 кВ</a></li>
          <li><a href="/katalog/maslyanye-35kv/">Масляные трансформаторы 35 кВ с РПН (ТМН/ТДН)</a></li>
          <li><a href="/katalog/maslyanye-35kv-pbv/">Масляные трансформаторы 35 кВ с ПБВ (ТМГ)</a></li>
          <li><a href="/katalog/special-transformatory/">Специальные и OEM трансформаторы</a></li>
        </ul>
      </div>
      <div>
        <strong class="block text-sm mb-2">Инженерные сервисы и разделы</strong>
        <ul>
          <li><a href="/calculator-tr/">Бесплатный онлайн-калькулятор трансформаторов и чертежи DXF / 3D STEP</a></li>
          <li><a href="/po-tz/">Изготовление по техническому заданию (опросный лист)</a></li>
          <li><a href="/postavka/">Условия поставки FCA Маньчжурия и сертификация ТР ТС</a></li>
          <li><a href="/kontakty/">Контакты и реквизиты</a></li>
          <li><a href="/politika-konfidencialnosti/">Политика конфиденциальности (152-ФЗ)</a></li>
        </ul>
      </div>
    </div>
  </footer>
`;

const CALCULATOR_FAQ = [
  {
    q: 'Бесплатен ли онлайн-калькулятор силовых трансформаторов и скачивание чертежей DXF / STEP?',
    a: 'Да, инженерный онлайн-калькулятор на hubeienergy.ru/calculator-tr/ полностью открыт и бесплатен без регистрации. Вы можете рассчитывать любые мощности от 100 до 63 000 кВА и бесплатно скачивать 2D-чертежи ЕСКД в форматах AutoCAD DXF, PDF и твёрдотельные 3D-модели STEP (AP214).',
  },
  {
    q: 'Как открыть скачанный файл чертежа .DXF и 3D-модель .STEP?',
    a: '2D-чертёж генерируется в формате AutoCAD DXF со слоями TANK, RADIATORS, BUSHINGS, DIMENSIONS и открывается без конвертации в AutoCAD, nanoCAD, КОМПАС-3D и BricsCAD. 3D-модель STEP (ISO 10303-21 AP214) строится на ядре Open CASCADE и импортируется в КОМПАС-3D, SolidWorks, Inventor и Revit.',
  },
  {
    q: 'Насколько точен предварительный расчёт массы, потерь и габаритов?',
    a: 'Математическая модель откалибрована по заводским базам данных Hubei Onearth и требованиям ГОСТ Р 52719-2007, ГОСТ 11677-85 и МЭК 60076. Погрешность по габаритным размерам и массе не превышает 3–5%, чего достаточно для стадии Проект (П) и компоновки КТП/БКТП.',
  },
  {
    q: 'Поддерживается ли расчёт нестандартных мощностей (1850, 3150, 7200 кВА)?',
    a: 'Да. Вы можете задать любую произвольную мощность от 100 до 63 000 кВА и нестандартные классы напряжения — система пересчитает магнитопровод по формуле Тихомирова, обмотки (Cu/Al), радиаторы охлаждения, катки ГОСТ 11677 и построит параметрический чертёж.',
  },
  {
    q: 'Можно ли рассчитать и заказать трансформатор с РПН (Huaming / MR) или ПБВ?',
    a: 'Да, онлайн-калькулятор поддерживает ПБВ (±2×2,5%) и РПН под нагрузкой (Huaming или Maschinenfabrik Reinhausen ±4×2,5%, ±6×1,5%, ±9×1,78%), автоматически корректируя габариты бака, расширителя и объём масла.',
  },
  {
    q: 'Рассчитывает ли система охлаждение ONAN (М) и ONAF (Д)?',
    a: 'Да, для масляных трансформаторов рассчитывается тепловой баланс, число панельных радиаторов и принудительное дутьё вентиляторами ONAF (Д) с резервированием N+1, а для сухих трансформаторов ТСЛ — охлаждение AN/AF.',
  },
  {
    q: 'Какие стандарты ГОСТ и ЕСКД проверяются при расчёте?',
    a: 'Нормативный инспектор проверяет соответствие ГОСТ Р 52719-2007, ГОСТ 11677-85 (колея и катки), ГОСТ 30830-2002 (МЭК 60076-1), ГОСТ 1516.3-96, ГОСТ 10693-81 (вводы), ПУЭ 7 и оформляет лист по ЕСКД ГОСТ 2.104 и ГОСТ 2.301.',
  },
  {
    q: 'Каков срок поставки рассчитанного трансформатора из Китая (FCA Маньчжурия)?',
    a: 'Срок производства на заводе составляет 45–75 дней. Поставка осуществляется на базисе FCA Маньчжурия (Инкотермс 2020) с протоколами FAT-испытаний, паспортом на русском языке и сертификатами ТР ТС 004/2011 и ТР ТС 020/2011.',
  },
];

const CALCULATOR_EXTRA_SCHEMAS = [
  {
    '@context': 'https://schema.org',
    '@type': ['WebApplication', 'SoftwareApplication'],
    name: 'Онлайн-калькулятор силовых трансформаторов и САПР ЕСКД (DXF / STEP) — Hubei Onearth',
    alternateName: 'Онлайн-расчет силовых трансформаторов 100–63000 кВА',
    url: 'https://hubeienergy.ru/calculator-tr/',
    applicationCategory: 'DesignApplication',
    applicationSubCategory: 'Engineering CAD / Power Transformer Calculator',
    operatingSystem: 'Web Browser (Windows, macOS, Linux, iOS, Android)',
    inLanguage: 'ru',
    isAccessibleForFree: true,
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'RUB',
    },
    description:
      'Открытый бесплатный инженерный онлайн-калькулятор электромагнитного, теплового и массо-габаритного расчёта трёхфазных масляных (ТМ, ТМГ, ТМН, ТДН, ТДНС) и сухих (ТСЛ, ТСЗЛ) силовых трансформаторов 100–63 000 кВА, 6–110 кВ с мгновенной генерацией чертежей ЕСКД в AutoCAD DXF, PDF и 3D-моделей STEP (Open CASCADE).',
    featureList: [
      'Расчёт типовых и нестандартных мощностей от 100 до 63 000 кВА (1850, 3150, 7200 кВА)',
      'Классы напряжения 6, 10, 20, 35 и 110 кВ, схемы Dyn11, Yyn0, YNd11',
      'Расчёт токов ВН/НН, потерь холостого хода P0 и КЗ Pk, напряжения КЗ uk%, КПД',
      'Сравнение медных (Cu) и алюминиевых (Al) обмоток, расчёт массы стали и масла',
      'Расчёт систем регулирования напряжения ПБВ и РПН (Huaming, MR) и охлаждения ONAN/ONAF',
      'Бесплатный экспорт 2D-чертежа ЕСКД в AutoCAD DXF и PDF по ГОСТ 2.104 / ГОСТ 2.301',
      'Генерация и скачивание твёрдотельной 3D-модели STEP AP214 на ядре Open CASCADE',
      'Нормативный контроль по ГОСТ Р 52719-2007, ГОСТ 11677-85, ГОСТ 30830-2002, ПУЭ 7',
    ],
    publisher: {
      '@id': 'https://hubeienergy.ru/#organization',
    },
  },
  {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: 'Как выполнить онлайн-расчёт силового трансформатора и скачать чертёж DXF / 3D STEP',
    description:
      'Пошаговая инструкция расчёта параметров силового трансформатора 100–63 000 кВА и получения габаритного чертежа ЕСКД на сайте hubeienergy.ru.',
    totalTime: 'PT1M',
    step: [
      {
        '@type': 'HowToStep',
        position: 1,
        name: 'Задайте электрические параметры',
        text: 'Выберите тип трансформатора (масляный ТМГ/ТМН/ТДН или сухой ТСЛ), номинальную мощность в кВА, напряжения ВН и НН, схему соединения обмоток и материал (медь Cu или алюминий Al).',
      },
      {
        '@type': 'HowToStep',
        position: 2,
        name: 'Получите электромагнитный и тепловой расчёт',
        text: 'Система мгновенно рассчитает токи ВН/НН, потери P0 и Pk, напряжение КЗ uk%, массу активной части и масла, число радиаторов ONAN/ONAF и колею катков по ГОСТ 11677-85.',
      },
      {
        '@type': 'HowToStep',
        position: 3,
        name: 'Постройте габаритный чертёж ЕСКД и 3D-модель',
        text: 'Инженерное ядро Open CASCADE автоматически построит 3 ортогональные проекции со штампом ГОСТ 2.104, размерными цепочками и спецификацией.',
      },
      {
        '@type': 'HowToStep',
        position: 4,
        name: 'Скачайте DXF, PDF или STEP бесплатно',
        text: 'Выгрузите векторный чертёж AutoCAD DXF, лист PDF или 3D-модель STEP (AP214) для вставки в проект подстанции или отправьте параметры на расчёт заводского ТКП.',
      },
    ],
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: CALCULATOR_FAQ.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a,
      },
    })),
  },
];

function buildProductSchema(name, description, url, voltageLabel) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name,
    description,
    url,
    brand: {
      '@type': 'Brand',
      name: 'Hubei Onearth Trading',
    },
    category: `Силовые трансформаторы ${voltageLabel}`,
    manufacturer: {
      '@id': 'https://hubeienergy.ru/#organization',
    },
    offers: {
      '@type': 'AggregateOffer',
      priceCurrency: 'RUB',
      availability: 'https://schema.org/InStock',
      offerCount: '8',
      seller: {
        '@id': 'https://hubeienergy.ru/#organization',
      },
    },
  };
}

const CALC_CTA_BOX = `
  <div class="bg-blue-50 border border-blue-200 p-5 rounded-2xl mt-6">
    <h2 class="text-base font-bold text-[#0b3d66] mb-2">Нужны точные габариты, масса и чертёж для проекта?</h2>
    <p class="text-sm text-slate-700 mb-3">
      Воспользуйтесь бесплатным <a href="/calculator-tr/" class="text-[#0b3d66] font-bold underline">онлайн-калькулятором силовых трансформаторов и САПР ЕСКД</a>: расчёт токов, потерь P₀/Pк, габаритов бака и скачивание чертежа AutoCAD DXF, PDF и 3D-модели STEP за 1 минуту.
    </p>
    <p class="text-sm text-slate-700">
      Также вы можете заполнить <a href="/po-tz/" class="text-[#0b3d66] font-bold underline">онлайн-опросный лист на изготовление по ТЗ</a> или изучить <a href="/postavka/" class="text-[#0b3d66] font-bold underline">условия поставки FCA Маньчжурия</a>.
    </p>
  </div>
`;

const HOME_PAGE_SSG = {
  route: '/',
  title: 'Силовые трансформаторы из Китая 10–35 кВ и онлайн-расчёт ЕСКД (DXF/STEP) — Hubei Onearth',
  description:
    'Прямые поставки сухих и масляных силовых трансформаторов 10, 20, 35 кВ (630–6300 кВА) из Китая (FCA Маньчжурия) и бесплатный инженерный онлайн-калькулятор расчёта параметров с экспортом чертежей AutoCAD DXF, PDF и 3D STEP по ГОСТ.',
  content: `
    <main class="max-w-7xl mx-auto px-4 py-8 space-y-8">
      <section class="space-y-4">
        <h1>Силовые трансформаторы из Китая 10, 20 и 35 кВ и инженерный онлайн-расчёт ЕСКД</h1>
        <p class="text-base text-slate-700 leading-relaxed">
          Компания <strong>Hubei Onearth Trading Company Limited</strong> организует прямые заводские поставки трёхфазных сухих и масляных силовых трансформаторов 10, 20, 35 и 110 кВ мощностью от 630 до 6300 кВА из Китая на условиях FCA Маньчжурия (Инкотермс 2020), а также предоставляет <strong>открытый бесплатный онлайн-калькулятор расчёта силовых трансформаторов</strong> с генерацией чертежей ЕСКД (DXF, PDF) и 3D-моделей STEP.
        </p>
        <p class="text-sm text-slate-700">
          <a href="/katalog/" class="font-bold text-[#0b3d66] underline">Перейти в каталог трансформаторов</a> ·
          <a href="/calculator-tr/" class="font-bold text-[#0b3d66] underline">Открыть онлайн-калькулятор и САПР (DXF / STEP)</a> ·
          <a href="/po-tz/" class="font-bold text-[#0b3d66] underline">Изготовление по ТЗ</a>
        </p>
      </section>

      <section class="bg-blue-50 border border-blue-200 p-6 rounded-2xl space-y-3">
        <h2>Бесплатный онлайн-калькулятор силовых трансформаторов 100–63 000 кВА и чертежи AutoCAD DXF / 3D STEP</h2>
        <p class="text-sm text-slate-700 leading-relaxed">
          На странице <a href="/calculator-tr/" class="font-bold text-[#0b3d66] underline">онлайн-расчёта силовых трансформаторов (/calculator-tr/)</a> инженеры-проектировщики и энергетики могут бесплатно и без регистрации выполнить электромагнитный, тепловой и массо-габаритный расчёт масляных (ТМ, ТМГ, ТМН, ТДН, ТДНС) и сухих (ТСЛ, ТСЗЛ) трансформаторов мощностью 100–63 000 кВА на классы напряжения 6, 10, 20, 35 и 110 кВ (включая нестандартные мощности 1850, 3150, 7200 кВА) с учётом ПБВ и РПН, охлаждения ONAN/ONAF, катков ГОСТ 11677-85 и мгновенно скачать векторный чертёж AutoCAD DXF, PDF и 3D STEP (Open CASCADE).
        </p>
      </section>

      <section class="space-y-4">
        <h2>Каталог силовых трансформаторов 10, 20 и 35 кВ из Китая</h2>
        <ul class="list-disc pl-5 space-y-1.5 text-sm text-slate-700">
          <li><a href="/katalog/suhie-litaya-10kv/">Сухие трансформаторы с литой изоляцией 10 кВ (630–2500 кВА, ПБВ ±2×2,5%)</a></li>
          <li><a href="/katalog/suhie-litaya-10kv-pp/">Сухие трансформаторы 10 кВ с пониженными потерями холостого хода (ECO / Step-Lap)</a></li>
          <li><a href="/katalog/suhie-litaya-20kv/">Сухие трансформаторы с литой изоляцией 20 кВ для кабельных сетей мегаполисов</a></li>
          <li><a href="/katalog/suhie-litaya-35kv/">Высоковольтные сухие трансформаторы с литой изоляцией 35 кВ</a></li>
          <li><a href="/katalog/suhie-litaya-35kv-pp/">Сухие трансформаторы 35 кВ со сниженными потерями (ECO)</a></li>
          <li><a href="/katalog/suhie-vozdushno-baryernaya-10kv/">Сухие трансформаторы с воздушно-барьерной изоляцией DuPont Nomex 10 кВ (класс H, 220°C)</a></li>
          <li><a href="/katalog/maslyanye-35kv/">Масляные трансформаторы 35 кВ с РПН Huaming/MR (ТМН, ТДН, ТДНС, 1000–6300 кВА)</a></li>
          <li><a href="/katalog/maslyanye-35kv-pbv/">Масляные герметичные трансформаторы 35 кВ с ПБВ (ТМГ, 630–2500 кВА)</a></li>
          <li><a href="/katalog/special-transformatory/">Специальные трансформаторы: печные, преобразовательные и OEM под бренд заказчика</a></li>
        </ul>
      </section>

      <section class="space-y-2 text-sm text-slate-700">
        <h2>Прямые поставки FCA Маньчжурия и контроль качества</h2>
        <p>Соответствие ГОСТ Р 52719-2007, МЭК 60076, ТР ТС 004/2011 и ТР ТС 020/2011. Обязательные приёмо-сдаточные испытания FAT, датчики удара ShockLog при ж/д доставке через Забайкальск. Подробнее в разделе <a href="/postavka/">Условия поставки FCA</a> или по телефону <a href="tel:+73432269889">+7 (343) 226-98-89</a>.</p>
      </section>
    </main>
  `,
};

const PAGES_TO_PRERENDER = [
  {
    route: '/katalog/',
    title: 'Каталог силовых трансформаторов из Китая — Hubei Onearth Trading | 10, 20, 35 кВ',
    description:
      'Каталог трехфазных сухих и масляных силовых трансформаторов 10, 20 и 35 кВ мощностью 630–6300 кВА. Поставка FCA Маньчжурия (Инкотермс 2020), соответствие ГОСТ 52719-2007.',
    content: `
      <main class="max-w-7xl mx-auto px-4 py-8 space-y-6">
        <h1>Каталог силового трансформаторного оборудования 10, 20 и 35 кВ</h1>
        <p class="text-base text-slate-700 leading-relaxed">
          Компания Hubei Onearth Trading Company Limited организует прямые заводские поставки трехфазных сухих и герметичных масляных трансформаторов на классы напряжения 10, 20 и 35 кВ мощностью от 630 до 6300 кВА. Оборудование сертифицировано по регламентам ТР ТС 004/2011, ТР ТС 020/2011 и полностью соответствует требованиям ГОСТ Р 52719-2007 и МЭК 60076. Базис поставки: FCA Маньчжурия (Инкотермс 2020).
        </p>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-6 my-6">
          <div class="border border-slate-200 p-5 rounded-xl bg-white shadow-sm">
            <h2 class="text-lg font-bold text-[#0b3d66] mb-3">1. Сухие трансформаторы с литой и воздушно-барьерной изоляцией</h2>
            <ul class="space-y-2 text-sm text-slate-700">
              <li><a href="/katalog/suhie-litaya-10kv/" class="text-[#0b3d66] hover:underline font-medium">Сухие трансформаторы с литой изоляцией 10 кВ (ПБВ ±2х2,5%, 630–2500 кВА)</a></li>
              <li><a href="/katalog/suhie-litaya-10kv-pp/" class="text-[#0b3d66] hover:underline font-medium">Сухие трансформаторы 10 кВ с пониженными потерями холостого хода (ECO)</a></li>
              <li><a href="/katalog/suhie-litaya-20kv/" class="text-[#0b3d66] hover:underline font-medium">Сухие трансформаторы с литой изоляцией 20 кВ для кабельных сетей мегаполисов</a></li>
              <li><a href="/katalog/suhie-litaya-35kv/" class="text-[#0b3d66] hover:underline font-medium">Высоковольтные сухие трансформаторы с литой изоляцией 35 кВ</a></li>
              <li><a href="/katalog/suhie-litaya-35kv-pp/" class="text-[#0b3d66] hover:underline font-medium">Сухие трансформаторы 35 кВ с пониженными потерями (Step-Lap)</a></li>
              <li><a href="/katalog/suhie-vozdushno-baryernaya-10kv/" class="text-[#0b3d66] hover:underline font-medium">Сухие трансформаторы с изоляцией DuPont Nomex (класс H, 220°C, 10 кВ)</a></li>
            </ul>
          </div>

          <div class="border border-slate-200 p-5 rounded-xl bg-white shadow-sm">
            <h2 class="text-lg font-bold text-[#0b3d66] mb-3">2. Масляные и специальные трансформаторы</h2>
            <ul class="space-y-2 text-sm text-slate-700">
              <li><a href="/katalog/maslyanye-35kv/" class="text-[#0b3d66] hover:underline font-medium">Масляные герметичные трансформаторы 35 кВ с РПН (Huaming / MR, до 6300 кВА)</a></li>
              <li><a href="/katalog/maslyanye-35kv-pbv/" class="text-[#0b3d66] hover:underline font-medium">Масляные трансформаторы 35 кВ с ПБВ ±2х2,5% (серия ТМГ, 630–2500 кВА)</a></li>
              <li><a href="/katalog/special-transformatory/" class="text-[#0b3d66] hover:underline font-medium">Трансформаторы специального назначения: печные, преобразовательные и OEM под бренд заказчика</a></li>
            </ul>
          </div>
        </div>
        ${CALC_CTA_BOX}
      </main>
    `,
    breadcrumbs: [
      { name: 'Главная', item: 'https://hubeienergy.ru/' },
      { name: 'Каталог', item: 'https://hubeienergy.ru/katalog/' },
    ],
  },
  {
    route: '/katalog/suhie-litaya-10kv/',
    title: 'Сухие трансформаторы с литой изоляцией 10 кВ купить от производителя — Hubei Onearth',
    description:
      'Каталог трехфазных сухих трансформаторов 10 кВ с литой эпоксидной смолой (630–2500 кВА). ПБВ ±2х2,5%, схема Д/Ун-11, класс изоляции F. Поставка из КНР на условиях FCA.',
    content: `
      <main class="max-w-7xl mx-auto px-4 py-8 space-y-6">
        <h1>Сухие трансформаторы с литой изоляцией на класс напряжения 10 кВ</h1>
        <p class="text-base text-slate-700 leading-relaxed">
          Компания Hubei Onearth Trading Co., Ltd. организует прямые заводские поставки трехфазных сухих трансформаторов с литой изоляцией мощностью от 630 до 2500 кВА на класс напряжения 10 кВ (ТСЛ, ТСЗЛ). Оборудование проектируется с учетом требований российских распределительных сетей, ПУЭ и ГОСТ Р 52719-2007.
        </p>
        <h2>Технические характеристики типоряда 10 / 0,4 кВ (630–2500 кВА)</h2>
        <table>
          <thead><tr><th>Мощность, кВА</th><th>ВН / НН, кВ</th><th>Схема</th><th>Регулирование</th><th>Uk, %</th><th>Изоляция</th></tr></thead>
          <tbody>
            <tr><td>630 кВА</td><td>10 / 0,4</td><td>Д/Ун-11</td><td>ПБВ ±2×2,5%</td><td>6,0%</td><td>Класс F / H (Hedrich)</td></tr>
            <tr><td>1000 кВА</td><td>10 / 0,4</td><td>Д/Ун-11</td><td>ПБВ ±2×2,5%</td><td>6,0%</td><td>Класс F / H (Hedrich)</td></tr>
            <tr><td>1250 кВА</td><td>10 / 0,4</td><td>Д/Ун-11</td><td>ПБВ ±2×2,5%</td><td>6,0%</td><td>Класс F / H (Hedrich)</td></tr>
            <tr><td>1600 кВА</td><td>10 / 0,4</td><td>Д/Ун-11</td><td>ПБВ ±2×2,5%</td><td>6,0%</td><td>Класс F / H (Hedrich)</td></tr>
            <tr><td>2500 кВА</td><td>10 / 0,4</td><td>Д/Ун-11</td><td>ПБВ ±2×2,5%</td><td>6,0%</td><td>Класс F / H (Hedrich)</td></tr>
          </tbody>
        </table>
        <p>Обмотки заливаются эпоксидным компаундом в глубоком вакууме Hedrich (частичные разряды не более 5–10 пКл). Встроены термодатчики PT100 с микропроцессорным блоком защиты. Поставка на базисе FCA Маньчжурия с протоколами FAT.</p>
        ${CALC_CTA_BOX}
      </main>
    `,
    breadcrumbs: [
      { name: 'Главная', item: 'https://hubeienergy.ru/' },
      { name: 'Каталог', item: 'https://hubeienergy.ru/katalog/' },
      { name: 'Сухие с литой изоляцией 10 кВ', item: 'https://hubeienergy.ru/katalog/suhie-litaya-10kv/' },
    ],
    extraSchemas: [
      buildProductSchema(
        'Сухие трансформаторы с литой изоляцией 10 кВ (630–2500 кВА)',
        'Трехфазные сухие силовые трансформаторы ТСЛ/ТСЗЛ 10/0,4 кВ с вакуумной литой изоляцией Hedrich, ПБВ ±2×2,5%, Д/Ун-11 по ГОСТ Р 52719-2007.',
        'https://hubeienergy.ru/katalog/suhie-litaya-10kv/',
        '10 кВ'
      ),
    ],
  },
  {
    route: '/katalog/suhie-litaya-10kv-pp/',
    title: 'Сухие трансформаторы 10 кВ с пониженными потерями (ECO) — Hubei Onearth Trading',
    description:
      'Энергоэффективные трехфазные сухие трансформаторы с литой изоляцией 10 кВ с пониженными потерями холостого хода (P0). Экономия электроэнергии до 25%. Поставка FCA.',
    content: `
      <main class="max-w-7xl mx-auto px-4 py-8 space-y-6">
        <h1>Сухие трансформаторы 10 кВ с пониженными потерями холостого хода (ECO)</h1>
        <p class="text-base text-slate-700 leading-relaxed">
          Энергоэффективные силовые трансформаторы серии «ПП» (ECO) мощностью 630–2500 кВА спроектированы для предприятий с круглосуточным графиком энергопотребления. Магнитопровод из анизотропной кремнистой стали со ступенчатым стыком Step-Lap снижает потери холостого хода (P₀) на 20–25% относительно базовых норм ГОСТ 52719-2007.
        </p>
        <h2>Экономическая окупаемость</h2>
        <p>Срок окупаемости за счет снижения технологических потерь составляет 1,8–2,4 года при промышленном тарифе от 8 руб./кВт·ч. Напряжение короткого замыкания Uk = 6,0%, ПБВ ±2×2,5%, схема Д/Ун-11.</p>
        ${CALC_CTA_BOX}
      </main>
    `,
    breadcrumbs: [
      { name: 'Главная', item: 'https://hubeienergy.ru/' },
      { name: 'Каталог', item: 'https://hubeienergy.ru/katalog/' },
      { name: 'Сухие 10 кВ с пониженными потерями', item: 'https://hubeienergy.ru/katalog/suhie-litaya-10kv-pp/' },
    ],
    extraSchemas: [
      buildProductSchema(
        'Сухие трансформаторы 10 кВ с пониженными потерями (ECO)',
        'Энергоэффективные сухие трансформаторы 10 кВ 630–2500 кВА со сниженными потерями холостого хода P0 на 20–25% (Step-Lap).',
        'https://hubeienergy.ru/katalog/suhie-litaya-10kv-pp/',
        '10 кВ ECO'
      ),
    ],
  },
  {
    route: '/katalog/suhie-litaya-20kv/',
    title: 'Сухие трансформаторы с литой изоляцией 20 кВ — Hubei Onearth Trading',
    description:
      'Высоковольтные сухие трансформаторы с литой эпоксидной изоляцией на 20 кВ мощностью 630–2500 кВА. ПБВ ±2х2,5%, схема Д/Ун-11, класс изоляции F. Поставка FCA.',
    content: `
      <main class="max-w-7xl mx-auto px-4 py-8 space-y-6">
        <h1>Сухие трансформаторы с литой изоляцией на класс напряжения 20 кВ</h1>
        <p class="text-base text-slate-700 leading-relaxed">
          Силовые сухие трансформаторы класса напряжения 20 кВ (630–2500 кВА) разработаны для современных кабельных распределительных сетей мегаполисов и промышленных узлов. Стойкость к грозовым импульсам BIL до 125 кВ, пожаробезопасность класса F1 по МЭК 60076-11, вакуумная заливка эпоксидной смолой без частичных разрядов.
        </p>
        ${CALC_CTA_BOX}
      </main>
    `,
    breadcrumbs: [
      { name: 'Главная', item: 'https://hubeienergy.ru/' },
      { name: 'Каталог', item: 'https://hubeienergy.ru/katalog/' },
      { name: 'Сухие 20 кВ', item: 'https://hubeienergy.ru/katalog/suhie-litaya-20kv/' },
    ],
    extraSchemas: [
      buildProductSchema(
        'Сухие трансформаторы с литой изоляцией 20 кВ (630–2500 кВА)',
        'Высоковольтные сухие трансформаторы 20 кВ с литой эпоксидной изоляцией, BIL до 125 кВ, ПБВ ±2×2,5%.',
        'https://hubeienergy.ru/katalog/suhie-litaya-20kv/',
        '20 кВ'
      ),
    ],
  },
  {
    route: '/katalog/suhie-litaya-35kv/',
    title: 'Сухие трансформаторы с литой изоляцией 35 кВ — Hubei Onearth Trading',
    description:
      'Высоковольтные сухие трансформаторы 35 кВ с литой изоляцией мощностью 630–2500 кВА. ПБВ ±2х2,5%, экологическая и пожарная безопасность F1/E2/C2. Поставка из КНР.',
    content: `
      <main class="max-w-7xl mx-auto px-4 py-8 space-y-6">
        <h1>Сухие трансформаторы с литой изоляцией на класс напряжения 35 кВ</h1>
        <p class="text-base text-slate-700 leading-relaxed">
          Высоковольтные сухие трансформаторы 35 кВ (630–2500 кВА) с литой изоляцией исключают риски возгорания и разлива масла на объектах с жесткими требованиями к пожарной и экологической безопасности (высотные комплексы, метрополитены, ЦОД, гидроузлы). Устойчивость к грозовому импульсу BIL до 170 кВ, классы F1/E2/C2.
        </p>
        ${CALC_CTA_BOX}
      </main>
    `,
    breadcrumbs: [
      { name: 'Главная', item: 'https://hubeienergy.ru/' },
      { name: 'Каталог', item: 'https://hubeienergy.ru/katalog/' },
      { name: 'Сухие 35 кВ', item: 'https://hubeienergy.ru/katalog/suhie-litaya-35kv/' },
    ],
    extraSchemas: [
      buildProductSchema(
        'Сухие трансформаторы с литой изоляцией 35 кВ',
        'Высоковольтные сухие трансформаторы 35 кВ с литой изоляцией, 630–2500 кВА, BIL до 170 кВ, F1/E2/C2.',
        'https://hubeienergy.ru/katalog/suhie-litaya-35kv/',
        '35 кВ'
      ),
    ],
  },
  {
    route: '/katalog/suhie-litaya-35kv-pp/',
    title: 'Сухие трансформаторы 35 кВ с пониженными потерями (ECO) — Hubei Onearth Trading',
    description:
      'Энергоэффективные сухие трансформаторы с литой изоляцией 35 кВ с пониженными потерями холостого хода. Мощности 630–2500 кВА, поставка FCA Маньчжурия.',
    content: `
      <main class="max-w-7xl mx-auto px-4 py-8 space-y-6">
        <h1>Сухие трансформаторы 35 кВ со сниженными потерями холостого хода (ECO)</h1>
        <p class="text-base text-slate-700 leading-relaxed">
          Высоковольтные сухие трансформаторы 35 кВ мощностью 630–2500 кВА в энергосберегающем исполнении со сниженным уровнем шума и оптимизированными потерями P₀ и Pк по ГОСТ Р 52719-2007.
        </p>
        ${CALC_CTA_BOX}
      </main>
    `,
    breadcrumbs: [
      { name: 'Главная', item: 'https://hubeienergy.ru/' },
      { name: 'Каталог', item: 'https://hubeienergy.ru/katalog/' },
      { name: 'Сухие 35 кВ ПП', item: 'https://hubeienergy.ru/katalog/suhie-litaya-35kv-pp/' },
    ],
    extraSchemas: [
      buildProductSchema(
        'Сухие трансформаторы 35 кВ с пониженными потерями (ECO)',
        'Энергоэффективные сухие трансформаторы 35 кВ 630–2500 кВА с технологией Step-Lap.',
        'https://hubeienergy.ru/katalog/suhie-litaya-35kv-pp/',
        '35 кВ ECO'
      ),
    ],
  },
  {
    route: '/katalog/suhie-vozdushno-baryernaya-10kv/',
    title: 'Сухие трансформаторы с изоляцией DuPont Nomex (класс H, 10 кВ) — Hubei Onearth',
    description:
      'Сухие трансформаторы с воздушно-барьерной изоляцией DuPont Nomex (класс нагревостойкости H, 220°C) на 10 кВ. Высокая перегрузочная способность до 150%.',
    content: `
      <main class="max-w-7xl mx-auto px-4 py-8 space-y-6">
        <h1>Сухие трансформаторы с воздушно-барьерной изоляцией DuPont Nomex, 10 кВ (класс H)</h1>
        <p class="text-base text-slate-700 leading-relaxed">
          В трансформаторах с воздушно-барьерной изоляцией применяется негорючая арамидная бумага DuPont Nomex с вакуумно-нагнетательной пропиткой (VPI) кремнийорганическим лаком. Класс нагревостойкости H (предельная рабочая температура 220°C), стойкость к циклическим перегрузкам до 150% и перепадам температур от -45°C до +40°C.
        </p>
        ${CALC_CTA_BOX}
      </main>
    `,
    breadcrumbs: [
      { name: 'Главная', item: 'https://hubeienergy.ru/' },
      { name: 'Каталог', item: 'https://hubeienergy.ru/katalog/' },
      { name: 'Сухие Nomex H-класс 10 кВ', item: 'https://hubeienergy.ru/katalog/suhie-vozdushno-baryernaya-10kv/' },
    ],
    extraSchemas: [
      buildProductSchema(
        'Сухие трансформаторы с изоляцией DuPont Nomex 10 кВ (класс H)',
        'Сухие трансформаторы с воздушно-барьерной изоляцией DuPont Nomex 220°C, пропитка VPI, перегрузочная способность до 150%.',
        'https://hubeienergy.ru/katalog/suhie-vozdushno-baryernaya-10kv/',
        '10 кВ Nomex H'
      ),
    ],
  },
  {
    route: '/katalog/maslyanye-35kv/',
    title: 'Масляные трансформаторы 35 кВ с РПН (ТМН, ТДН, ТДНС) купить из Китая — цены завода',
    description:
      'Трехфазные масляные силовые трансформаторы 35 кВ мощностью 1000–6300 кВА с РПН (Huaming / MR). Климатическое исполнение У1 и ХЛ1 (-60°C), FAT-тесты, поставка FCA.',
    content: `
      <main class="max-w-7xl mx-auto px-4 py-8 space-y-6">
        <h1>Силовые масляные трансформаторы 35 кВ с РПН (ТМН, ТДН, ТДНС)</h1>
        <p class="text-base text-slate-700 leading-relaxed">
          Hubei Onearth Trading Company Limited поставляет силовые масляные трансформаторы класса напряжения 35 кВ мощностью от 1000 до 6300 кВА для промышленных подстанций, ГОКов и сетевых операторов. Климатическое исполнение У1 и ХЛ1 (до -60°C), регулирование под нагрузкой РПН Huaming или Maschinenfabrik Reinhausen (MR).
        </p>
        <h2>Типоряд масляных трансформаторов 35 кВ</h2>
        <table>
          <thead><tr><th>Модель</th><th>Мощность, кВА</th><th>ВН / НН, кВ</th><th>Регулирование</th><th>Uk, %</th><th>Охлаждение</th></tr></thead>
          <tbody>
            <tr><td>ТМН-1000/35</td><td>1000</td><td>35 / 6,3–10,5</td><td>РПН ±4×2,5%</td><td>6,5%</td><td>ONAN (М)</td></tr>
            <tr><td>ТМН-2500/35</td><td>2500</td><td>35 / 6,3–10,5</td><td>РПН ±4×2,5%</td><td>6,5%</td><td>ONAN (М)</td></tr>
            <tr><td>ТМН-4000/35</td><td>4000</td><td>35 / 6,3–10,5</td><td>РПН ±6×1,5%</td><td>7,5%</td><td>ONAN (М)</td></tr>
            <tr><td>ТМН-6300/35</td><td>6300</td><td>35 / 6,3–10,5</td><td>РПН ±6×1,5%</td><td>7,5%</td><td>ONAN / ONAF</td></tr>
          </tbody>
        </table>
        <p>Комплектация: газовое реле Бухгольца, стрелочный маслоуказатель, манометрический термометр, предохранительный клапан, катки по ГОСТ 11677-85. Поставка FCA Маньчжурия.</p>
        ${CALC_CTA_BOX}
      </main>
    `,
    breadcrumbs: [
      { name: 'Главная', item: 'https://hubeienergy.ru/' },
      { name: 'Каталог', item: 'https://hubeienergy.ru/katalog/' },
      { name: 'Масляные 35 кВ с РПН', item: 'https://hubeienergy.ru/katalog/maslyanye-35kv/' },
    ],
    extraSchemas: [
      buildProductSchema(
        'Масляные силовые трансформаторы 35 кВ с РПН (1000–6300 кВА)',
        'Трехфазные масляные трансформаторы ТМН/ТДН 35 кВ с переключателями РПН Huaming и MR, исполнение У1/ХЛ1.',
        'https://hubeienergy.ru/katalog/maslyanye-35kv/',
        '35 кВ РПН'
      ),
    ],
  },
  {
    route: '/katalog/maslyanye-35kv-pbv/',
    title: 'Масляные герметичные трансформаторы 35 кВ с ПБВ (ТМГ) — Hubei Onearth Trading',
    description:
      'Масляные герметичные трансформаторы ТМГ 35 кВ с гофрированным баком и ПБВ ±2х2,5%, 630–2500 кВА. Поставка на условиях FCA Маньчжурия.',
    content: `
      <main class="max-w-7xl mx-auto px-4 py-8 space-y-6">
        <h1>Масляные герметичные трансформаторы 35 кВ с ПБВ (серия ТМГ)</h1>
        <p class="text-base text-slate-700 leading-relaxed">
          Трехфазные герметичные масляные трансформаторы типа ТМГ на класс напряжения 35 кВ мощностью 630–2500 кВА с гофрированным баком и переключением без возбуждения ПБВ ±2×2,5%. Напряжение НН — 0,4 / 6,3 / 10,5 кВ; схемы соединения Д/Ун-11 и У/Ун-0.
        </p>
        ${CALC_CTA_BOX}
      </main>
    `,
    breadcrumbs: [
      { name: 'Главная', item: 'https://hubeienergy.ru/' },
      { name: 'Каталог', item: 'https://hubeienergy.ru/katalog/' },
      { name: 'Масляные 35 кВ с ПБВ', item: 'https://hubeienergy.ru/katalog/maslyanye-35kv-pbv/' },
    ],
    extraSchemas: [
      buildProductSchema(
        'Масляные герметичные трансформаторы 35 кВ с ПБВ (ТМГ)',
        'Герметичные трансформаторы ТМГ 35 кВ 630–2500 кВА с гофрированным баком и ПБВ ±2×2,5%.',
        'https://hubeienergy.ru/katalog/maslyanye-35kv-pbv/',
        '35 кВ ПБВ'
      ),
    ],
  },
  {
    route: '/katalog/special-transformatory/',
    title: 'Трансформаторы специального назначения (OEM / Выпрямители / Печные) — Hubei Onearth',
    description:
      'Силовые трансформаторы для тиристорных выпрямителей, электропечей, тяговых подстанций и OEM-производство под брендом заказчика в Китае.',
    content: `
      <main class="max-w-7xl mx-auto px-4 py-8 space-y-6">
        <h1>Трансформаторы специального назначения (OEM / Выпрямители / Печные)</h1>
        <p class="text-base text-slate-700 leading-relaxed">
          Проектирование и выпуск узкоспециализированного силового оборудования для 6-, 12- и 24-пульсных выпрямителей, дуговых и индукционных электропечей, тяговых подстанций, а также OEM-производство под торговой маркой заказчика (Private Label) с документацией на русском языке.
        </p>
        ${CALC_CTA_BOX}
      </main>
    `,
    breadcrumbs: [
      { name: 'Главная', item: 'https://hubeienergy.ru/' },
      { name: 'Каталог', item: 'https://hubeienergy.ru/katalog/' },
      { name: 'Специальные трансформаторы', item: 'https://hubeienergy.ru/katalog/special-transformatory/' },
    ],
    extraSchemas: [
      buildProductSchema(
        'Трансформаторы специального назначения (печные, преобразовательные, OEM)',
        'Специальные силовые трансформаторы под ТЗ для выпрямителей, электропечей и OEM-поставок.',
        'https://hubeienergy.ru/katalog/special-transformatory/',
        'Специальные / OEM'
      ),
    ],
  },
  {
    route: '/calculator-tr/',
    title: 'Онлайн-расчёт силовых трансформаторов и чертежи ЕСКД (DXF / PDF / 3D STEP) — Hubei Onearth',
    description:
      'Открытый бесплатный онлайн-калькулятор силовых трансформаторов 100–63 000 кВА (6–110 кВ). Расчёт токов, потерь P0/Pк, uk%, массы, габаритов бака, РПН/ПБВ и скачивание чертежа AutoCAD DXF, PDF и 3D-модели STEP по ГОСТ.',
    content: `
      <main class="max-w-7xl mx-auto px-4 py-8 space-y-6">
        <h1>Онлайн-расчёт силовых трансформаторов и чертежи ЕСКД (DXF / PDF / 3D STEP)</h1>
        <p class="text-base text-slate-700 leading-relaxed">
          Открытая бесплатная инженерная САПР-система <strong>Hubei Onearth Trading</strong> на <code>hubeienergy.ru/calculator-tr/</code> выполняет предварительный электромагнитный, тепловой и массо-габаритный расчёт трёхфазных масляных (<strong>ТМ, ТМГ, ТМН, ТДН, ТДНС, ТРДН</strong>) и сухих (<strong>ТСЛ, ТСЗЛ, ТСВБ</strong>) силовых трансформаторов мощностью от <strong>100 до 63 000 кВА</strong> на классы напряжения <strong>6, 10, 20, 35 и 110 кВ</strong>.
        </p>
        <p class="text-base text-slate-700 leading-relaxed">
          Онлайн-калькулятор автоматически рассчитывает номинальные токи ВН и НН, потери холостого хода P₀ и короткого замыкания Pк, напряжение КЗ uк%, КПД, диаметр стержня магнитопровода, массу меди (Cu) или алюминия (Al), электротехнической стали и трансформаторного масла, тепловой баланс и число панельных радиаторов ONAN/ONAF, колею катков по ГОСТ 11677-85, габариты бака с учётом ПБВ и РПН (Huaming / MR) и генерирует чертёж ЕСКД на ядре Open CASCADE для бесплатного скачивания в <strong>AutoCAD DXF</strong>, <strong>PDF</strong> и <strong>3D STEP (AP214)</strong>.
        </p>

        <h2>Справочная таблица типовых мощностей трансформаторов (ГОСТ Р 52719-2007)</h2>
        <table>
          <thead>
            <tr><th>Модель</th><th>ВН / НН, кВ</th><th>Схема</th><th>P₀ / Pк, кВт</th><th>uк%</th><th>Габариты L×B×H, мм</th><th>Масса, кг</th></tr>
          </thead>
          <tbody>
            <tr><td>ТМГ-630/10/0,4</td><td>10 / 0,4</td><td>Dyn11</td><td>1,20 / 7,60</td><td>5,5%</td><td>1580×980×1750</td><td>2 150</td></tr>
            <tr><td>ТМГ-1000/10/0,4</td><td>10 / 0,4</td><td>Dyn11</td><td>1,65 / 10,8</td><td>5,5%</td><td>1750×1120×1920</td><td>2 980</td></tr>
            <tr><td>ТМГ-1600/10/0,4</td><td>10 / 0,4</td><td>Dyn11</td><td>2,35 / 16,5</td><td>6,0%</td><td>1980×1260×2150</td><td>4 150</td></tr>
            <tr><td>ТМН-2500/35/10,5 (РПН)</td><td>35 / 10,5</td><td>YNd11</td><td>4,20 / 23,5</td><td>6,5%</td><td>2750×1950×2950</td><td>7 900</td></tr>
            <tr><td>ТМН-6300/35/10,5 (РПН)</td><td>35 / 10,5</td><td>YNd11</td><td>8,20 / 46,5</td><td>7,5%</td><td>3550×2450×3450</td><td>15 400</td></tr>
            <tr><td>ТДН-10000/35/10,5 (ONAF)</td><td>35 / 10,5</td><td>YNd11</td><td>11,5 / 62,0</td><td>7,5%</td><td>4100×2850×3850</td><td>21 800</td></tr>
            <tr><td>ТДН-16000/110/10,5 (ONAF)</td><td>110 / 10,5</td><td>YNd11</td><td>18,5 / 85,0</td><td>10,5%</td><td>5200×3600×4950</td><td>36 500</td></tr>
            <tr><td>ТДН-25000/110/10,5 (ONAF)</td><td>110 / 10,5</td><td>YNd11</td><td>26,0 / 120,0</td><td>10,5%</td><td>5800×4100×5350</td><td>48 000</td></tr>
            <tr><td>ТСЛ-1000/10/0,4 (Сухой)</td><td>10 / 0,4</td><td>Dyn11</td><td>1,95 / 9,80</td><td>6,0%</td><td>1650×1020×1820</td><td>2 650</td></tr>
            <tr><td>ТСЛ-1600/10/0,4 (Сухой)</td><td>10 / 0,4</td><td>Dyn11</td><td>2,65 / 13,5</td><td>6,0%</td><td>1880×1150×2050</td><td>3 780</td></tr>
            <tr><td>ТСЛ-2500/10/0,4 (Сухой)</td><td>10 / 0,4</td><td>Dyn11</td><td>3,90 / 19,8</td><td>6,0%</td><td>2150×1280×2280</td><td>5 450</td></tr>
          </tbody>
        </table>

        <h2>Методология расчёта и нестандартные мощности (1850, 3150, 7200 кВА)</h2>
        <p>Диаметр стержня магнитопровода рассчитывается по формуле Тихомирова Dc = kd × (S_фазы)^0.25 × (50 / f)^0.25. Поддерживается мгновенное сравнение медных (Cu) и алюминиевых (Al) обмоток по габаритам, массе масла и потерям, а также проверка соответствия ГОСТ Р 52719-2007, ГОСТ 11677-85, ГОСТ 30830-2002 (МЭК 60076-1), ГОСТ 1516.3-96, ГОСТ 10693-81 и ПУЭ 7.</p>

        <h2>Часто задаваемые вопросы (FAQ)</h2>
        <dl>
          ${CALCULATOR_FAQ.map((f) => `<dt><strong>${f.q}</strong></dt><dd>${f.a}</dd>`).join('\n          ')}
        </dl>

        <p>
          Связанные разделы: <a href="/katalog/maslyanye-35kv/">Масляные трансформаторы 35 кВ с РПН</a> ·
          <a href="/katalog/suhie-litaya-10kv/">Сухие литые трансформаторы 10 кВ</a> ·
          <a href="/po-tz/">Изготовление по ТЗ</a> ·
          <a href="/postavka/">Поставка FCA Маньчжурия</a>.
        </p>
      </main>
    `,
    breadcrumbs: [
      { name: 'Главная', item: 'https://hubeienergy.ru/' },
      { name: 'Онлайн-расчёт силовых трансформаторов и чертежи ЕСКД', item: 'https://hubeienergy.ru/calculator-tr/' },
    ],
    extraSchemas: CALCULATOR_EXTRA_SCHEMAS,
  },
  {
    route: '/po-tz/',
    title: 'Изготовление силовых трансформаторов по ТЗ и опросным листам — Hubei Onearth',
    description:
      'Проектирование и изготовление сухих и масляных трансформаторов 10–35 кВ в Китае по техническому заданию, опросному листу или однолинейной схеме заказчика.',
    content: `
      <main class="max-w-7xl mx-auto px-4 py-8 space-y-6">
        <h1>Изготовление силовых трансформаторов по техническому заданию (ТЗ)</h1>
        <p class="text-base text-slate-700 leading-relaxed">
          Hubei Onearth Trading Co., Ltd. организует расчёт и производство нестандартных силовых трансформаторов на заводах КНР под технические условия заказчика. Принимаем в работу однолинейные схемы, проектные спецификации и опросные листы институтов ЭС/ЭП.
        </p>
        ${CALC_CTA_BOX}
      </main>
    `,
    breadcrumbs: [
      { name: 'Главная', item: 'https://hubeienergy.ru/' },
      { name: 'Изготовление по ТЗ', item: 'https://hubeienergy.ru/po-tz/' },
    ],
  },
  {
    route: '/postavka/',
    title: 'Условия поставки FCA Маньчжурия и импорт электрооборудования — Hubei Onearth',
    description:
      'Поставка силовых трансформаторов из Китая на условиях FCA Маньчжурия (Инкотермс 2020). Датчики удара, таможенная очистка, ТР ТС 004/020, доставка по РФ.',
    content: `
      <main class="max-w-7xl mx-auto px-4 py-8 space-y-6">
        <h1>Условия поставки оборудования, логистика FCA и таможенный регламент</h1>
        <p class="text-base text-slate-700 leading-relaxed">
          Поставка высоковольтных силовых трансформаторов 10–35 кВ мощностью 630–6300 кВА на условиях FCA Маньчжурия (Incoterms 2020) с контролем динамических нагрузок (регистраторы ударов ShockLog / SpotSee), перегрузкой на колею 1520 мм на станции Забайкальск и полным пакетом документов (паспорт, FAT, ТР ТС 004/2011 и 020/2011).
        </p>
        ${CALC_CTA_BOX}
      </main>
    `,
    breadcrumbs: [
      { name: 'Главная', item: 'https://hubeienergy.ru/' },
      { name: 'Поставка и импорт', item: 'https://hubeienergy.ru/postavka/' },
    ],
  },
  {
    route: '/kontakty/',
    title: 'Контакты и реквизиты — Hubei Onearth Trading Company Limited',
    description:
      'Контакты официального представителя Hubei Onearth Trading Company Limited: телефон +7 (343) 226-98-89, e-mail info@hubeienergy.ru. Прямые поставки трансформаторов из КНР.',
    content: `
      <main class="max-w-7xl mx-auto px-4 py-8 space-y-6">
        <h1>Контакты и реквизиты компании Hubei Onearth Trading Company Limited</h1>
        <p class="text-base text-slate-700 leading-relaxed">
          Телефон: <a href="tel:+73432269889">+7 (343) 226-98-89</a>. E-mail: <a href="mailto:info@hubeienergy.ru">info@hubeienergy.ru</a>. Адрес в КНР: No.9-1, Third Group, Sanyuan, Huilong, Hanchuan, Xiaogan city, Hubei province, China.
        </p>
        ${CALC_CTA_BOX}
      </main>
    `,
    breadcrumbs: [
      { name: 'Главная', item: 'https://hubeienergy.ru/' },
      { name: 'Контакты', item: 'https://hubeienergy.ru/kontakty/' },
    ],
  },
  {
    route: '/politika-konfidencialnosti/',
    title: 'Политика конфиденциальности — Hubei Onearth Trading Company Limited',
    description:
      'Политика обработки персональных данных в соответствии с 152-ФЗ. Hubei Onearth Trading Company Limited.',
    content: `
      <main class="max-w-7xl mx-auto px-4 py-8 space-y-6">
        <h1>Политика конфиденциальности</h1>
        <p class="text-base text-slate-700 leading-relaxed">
          Политика обработки персональных данных пользователей в соответствии с Федеральным законом РФ № 152-ФЗ. E-mail оператора: info@hubeienergy.ru.
        </p>
      </main>
    `,
    breadcrumbs: [
      { name: 'Главная', item: 'https://hubeienergy.ru/' },
      { name: 'Политика конфиденциальности', item: 'https://hubeienergy.ru/politika-konfidencialnosti/' },
    ],
  },
];

function buildBreadcrumbsJsonLd(breadcrumbs) {
  if (!breadcrumbs || breadcrumbs.length === 0) return '';
  const obj = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: breadcrumbs.map((b, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: b.name,
      item: b.item,
    })),
  };
  return `\n    <script type="application/ld+json">\n${JSON.stringify(obj, null, 2)}\n    </script>`;
}

function buildExtraSchemasJsonLd(extraSchemas) {
  if (!extraSchemas || extraSchemas.length === 0) return '';
  return extraSchemas
    .map((obj) => `\n    <script type="application/ld+json">\n${JSON.stringify(obj, null, 2)}\n    </script>`)
    .join('');
}

function writeStaticHtml(targetRelativePath, title, description, canonicalUrl, bodyHtml, breadcrumbs, extraSchemas) {
  const fullDirPath = targetRelativePath ? path.join(distDir, targetRelativePath) : distDir;
  if (!fs.existsSync(fullDirPath)) {
    fs.mkdirSync(fullDirPath, { recursive: true });
  }

  let html = rawBaseIndexHtml;

  const segments = targetRelativePath ? targetRelativePath.split(/[\/\\]/).filter(Boolean) : [];
  const rootPrefix = segments.length > 0 ? '../'.repeat(segments.length) : './';
  html = html.replaceAll('./assets/', `${rootPrefix}assets/`);
  html = html.replaceAll('./images/', `${rootPrefix}images/`);
  html = html.replaceAll('./favicon', `${rootPrefix}favicon`);
  html = html.replaceAll('./apple-touch-icon', `${rootPrefix}apple-touch-icon`);

  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${title}</title>`);
  html = html.replace(
    /<meta\s+name="description"\s+content="[\s\S]*?"\s*\/>/i,
    `<meta name="description" content="${description}" />`
  );
  html = html.replace(
    /<link\s+rel="canonical"\s+href=".*?"\s*\/>/i,
    `<link rel="canonical" href="${canonicalUrl}" />`
  );
  html = html.replace(
    /<meta\s+property="og:title"\s+content="[\s\S]*?"\s*\/>/i,
    `<meta property="og:title" content="${title}" />`
  );
  html = html.replace(
    /<meta\s+property="og:description"\s+content="[\s\S]*?"\s*\/>/i,
    `<meta property="og:description" content="${description}" />`
  );
  html = html.replace(
    /<meta\s+property="og:url"\s+content=".*?"\s*\/>/i,
    `<meta property="og:url" content="${canonicalUrl}" />`
  );

  const schemaInjections = buildBreadcrumbsJsonLd(breadcrumbs) + buildExtraSchemasJsonLd(extraSchemas);
  if (schemaInjections) {
    html = html.replace('</head>', `${schemaInjections}\n  </head>`);
  }

  const fullBody = `${SHARED_HEADER_HTML}${bodyHtml}${SHARED_FOOTER_HTML}`;
  html = html.replace('<div id="root"></div>', `<div id="root">${fullBody}</div>`);

  fs.writeFileSync(path.join(fullDirPath, 'index.html'), html);
  console.log(`Generated SSG snapshot: ${targetRelativePath || '/'}index.html`);
}

// 1. Prerender Home Page into dist/index.html (critical for Googlebot, YandexBot, and AI Overviews!)
writeStaticHtml(
  '',
  HOME_PAGE_SSG.title,
  HOME_PAGE_SSG.description,
  'https://hubeienergy.ru/',
  HOME_PAGE_SSG.content,
  [{ name: 'Главная', item: 'https://hubeienergy.ru/' }],
  []
);

// 2. Prerender all subpages
PAGES_TO_PRERENDER.forEach((page) => {
  const relPath = page.route.replace(/^\//, '');
  const canonicalUrl = `https://hubeienergy.ru${page.route}`;
  writeStaticHtml(relPath, page.title, page.description, canonicalUrl, page.content, page.breadcrumbs, page.extraSchemas);
});

// 3. Create 404.html fallback (clean SPA shell for GitHub Pages staging)
fs.writeFileSync(path.join(distDir, '404.html'), rawBaseIndexHtml);
console.log('✅ Generated dist/404.html');

// 4. Create .nojekyll in dist to bypass Jekyll processing on GitHub Pages
fs.writeFileSync(path.join(distDir, '.nojekyll'), '');
console.log('✅ Generated dist/.nojekyll');

// Never emit CNAME into dist (custom domain hubeienergy.ru is served by VPS, not GitHub Pages)
const distCnamePath = path.join(distDir, 'CNAME');
if (fs.existsSync(distCnamePath)) {
  fs.unlinkSync(distCnamePath);
}
console.log(`ℹ️ Target mode: ${isStaging ? 'STAGING (GitHub Pages without CNAME)' : 'PRODUCTION (VPS hubeienergy.ru)'}`);
console.log('🎉 SSG snapshots successfully generated (including Home Page, Schema.org WebApplication/HowTo/FAQPage/Product, and crawlable links).');
