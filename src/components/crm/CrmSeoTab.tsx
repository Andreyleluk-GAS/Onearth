import React, { useState, useEffect, useCallback } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FileCode2,
  Globe,
  RefreshCw,
  Rocket,
  Save,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { crmApi, SeoAuditResult, SeoGlobalConfig, SeoPageConfig } from '../../services/crmApi';

export const CrmSeoTab: React.FC = () => {
  const [globalCfg, setGlobalCfg] = useState<SeoGlobalConfig | null>(null);
  const [pages, setPages] = useState<SeoPageConfig[]>([]);
  const [sitemapPreview, setSitemapPreview] = useState<string>('');
  const [selectedPath, setSelectedPath] = useState<string>('/');
  const [editPage, setEditPage] = useState<SeoPageConfig | null>(null);

  const [subTab, setSubTab] = useState<'pages' | 'global' | 'robots' | 'audit'>('pages');
  const [audit, setAudit] = useState<SeoAuditResult | null>(null);

  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [applying, setApplying] = useState<boolean>(false);
  const [pingingIndexNow, setPingingIndexNow] = useState<boolean>(false);
  const [indexNowLast, setIndexNowLast] = useState<string>('');
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const showNotice = (type: 'ok' | 'err', text: string) => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 5000);
  };

  const loadSeo = useCallback(async () => {
    setLoading(true);
    try {
      const data = await crmApi.getSeo();
      setGlobalCfg(data.global);
      setPages(data.pages);
      setSitemapPreview(data.sitemapPreview || '');
      if (data.indexnowLastSubmit) setIndexNowLast(data.indexnowLastSubmit);
      const found = data.pages.find((p) => p.path === selectedPath) || data.pages[0] || null;
      if (found) {
        setSelectedPath(found.path);
        setEditPage({ ...found });
      }
    } catch (err: any) {
      showNotice('err', err?.message || 'Ошибка загрузки SEO-настроек');
    } finally {
      setLoading(false);
    }
  }, [selectedPath]);

  useEffect(() => {
    loadSeo();
  }, []);

  const handleSelectPage = (path: string) => {
    setSelectedPath(path);
    const found = pages.find((p) => p.path === path);
    if (found) setEditPage({ ...found });
  };

  const handleSavePage = async () => {
    if (!editPage) return;
    setSaving(true);
    try {
      const res = await crmApi.upsertSeoPage(editPage);
      setPages(res.pages);
      showNotice('ok', `SEO для ${editPage.path} сохранено в БД. Нажмите «Применить SEO на сайте», чтобы обновить HTML.`);
    } catch (err: any) {
      showNotice('err', err?.message || 'Ошибка сохранения страницы');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveGlobal = async () => {
    if (!globalCfg) return;
    setSaving(true);
    try {
      const { id, updated_at, last_applied_at, ...payload } = globalCfg;
      const res = await crmApi.updateSeoGlobal(payload);
      setGlobalCfg(res.global);
      showNotice('ok', 'Глобальные SEO-настройки и robots.txt сохранены в БД.');
    } catch (err: any) {
      showNotice('err', err?.message || 'Ошибка сохранения глобальных настроек');
    } finally {
      setSaving(false);
    }
  };

  const handleApplyToSite = async () => {
    setApplying(true);
    try {
      const res = await crmApi.applySeoToSite();
      if (res.applied) {
        showNotice(
          'ok',
          `Применено на боевом сайте! Обновлено SSG HTML-файлов: ${res.patchedFiles}, URL в sitemap.xml: ${res.sitemapUrls}.`
        );
        await loadSeo();
      } else {
        showNotice('err', res.detail || 'Не удалось применить SEO на диске');
      }
    } catch (err: any) {
      showNotice('err', err?.message || 'Ошибка применения SEO');
    } finally {
      setApplying(false);
    }
  };

  const handleRunAudit = async () => {
    setSubTab('audit');
    try {
      const res = await crmApi.runSeoAudit();
      setAudit(res);
    } catch (err: any) {
      showNotice('err', err?.message || 'Ошибка SEO-аудита');
    }
  };

  const handleSubmitIndexNow = async () => {
    setPingingIndexNow(true);
    try {
      const res = await crmApi.submitIndexNow();
      const ya = res.engines?.yandex;
      const bing = res.engines?.bing_indexnow;
      if (res.ok) {
        setIndexNowLast(res.submittedAt);
        showNotice(
          'ok',
          `IndexNow: отправлено ${res.urlCount} URL! Яндекс HTTP ${ya?.status || 0}, Bing HTTP ${bing?.status || 0}.`
        );
      } else {
        showNotice(
          'err',
          `IndexNow ошибка: Яндекс (${ya?.status}: ${ya?.detail}), Bing (${bing?.status}: ${bing?.detail})`
        );
      }
    } catch (err: any) {
      showNotice('err', err?.message || 'Ошибка отправки IndexNow');
    } finally {
      setPingingIndexNow(false);
    }
  };

  const titleLen = editPage?.title?.length || 0;
  const descLen = editPage?.description?.length || 0;

  return (
    <div className="space-y-5 animate-fadeIn">
      {/* Header & Apply Bar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-[#072640] flex items-center gap-2">
            <Search className="w-6 h-6 text-[#0b3d66]" />
            <span>Центр управления SEO (hubeienergy.ru)</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Управление Title, Description, H1, Canonical, robots.txt, sitemap.xml и кодами вебмастеров с мгновенным обновлением SSG HTML на сервере
            {globalCfg?.last_applied_at ? ` · Применено: ${globalCfg.last_applied_at.replace('T', ' ').slice(0, 16)} UTC` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleRunAudit}
            className="inline-flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4 text-[#0b3d66]" /> SEO-аудит
          </button>

          <button
            type="button"
            disabled={pingingIndexNow}
            onClick={handleSubmitIndexNow}
            title={indexNowLast ? `Последняя отправка IndexNow: ${indexNowLast.replace('T', ' ').slice(0, 16)} UTC` : 'Мгновенно уведомить Яндекс и Bing об обновлении всех страниц сайта'}
            className="inline-flex items-center gap-1.5 bg-[#0b3d66] hover:bg-[#072640] disabled:opacity-60 text-white px-3.5 py-2 rounded-xl text-xs font-bold shadow-xs cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-[#e6a417]" />
            {pingingIndexNow ? 'Отправка...' : 'IndexNow (Яндекс / Bing)'}
          </button>

          <button
            type="button"
            disabled={applying}
            onClick={handleApplyToSite}
            className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white px-4 py-2 rounded-xl text-xs font-extrabold shadow-xs cursor-pointer"
          >
            <Rocket className="w-4 h-4" />
            {applying ? 'Применение...' : 'Применить SEO на сайте'}
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-bold flex items-center gap-2 ${
            notice.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {notice.type === 'ok' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{notice.text}</span>
        </div>
      )}

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            ['pages', `Мета-теги страниц (${pages.length})`],
            ['global', 'Глобальные SEO и Вебмастеры'],
            ['robots', 'robots.txt и sitemap.xml'],
            ['audit', 'SEO-аудит сайта'],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => (k === 'audit' ? handleRunAudit() : setSubTab(k))}
            className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
              subTab === k
                ? 'bg-[#0b3d66] text-white border-[#0b3d66]'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading && <div className="text-xs text-slate-400 py-8 text-center">Загрузка SEO-конфигурации...</div>}

      {/* SUBTAB 1: PER-PAGE META EDITOR */}
      {!loading && subTab === 'pages' && editPage && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Page List */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3 max-h-[640px] overflow-y-auto space-y-1">
            <div className="text-[11px] font-bold text-slate-400 uppercase px-2.5 py-1.5">Страницы сайта</div>
            {pages.map((p) => (
              <button
                key={p.path}
                type="button"
                onClick={() => handleSelectPage(p.path)}
                className={`w-full text-left px-3 py-2.5 rounded-xl text-xs transition-all cursor-pointer ${
                  selectedPath === p.path
                    ? 'bg-[#0b3d66] text-white font-bold'
                    : 'hover:bg-slate-100 text-slate-700'
                }`}
              >
                <div className="font-mono text-[11px] truncate">{p.path}</div>
                <div
                  className={`text-[10px] truncate mt-0.5 ${
                    selectedPath === p.path ? 'text-slate-200' : 'text-slate-400'
                  }`}
                >
                  {p.title}
                </div>
              </button>
            ))}
          </div>

          {/* Page Editor + SERP Preview */}
          <div className="lg:col-span-2 space-y-5">
            {/* Live Yandex SERP Snippet Preview */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <div className="text-[11px] font-bold text-slate-400 uppercase mb-2 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#e6a417]" /> Превью сниппета в поиске Яндекса
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div className="text-[11px] text-emerald-700 font-medium truncate">
                  {editPage.canonical || `https://hubeienergy.ru${editPage.path}`}
                </div>
                <div className="text-base font-bold text-[#1a0dab] leading-snug">
                  {editPage.title || 'Без заголовка'}
                </div>
                <div className="text-xs text-slate-600 leading-relaxed">
                  {editPage.description || 'Описание страницы не задано.'}
                </div>
              </div>
            </div>

            {/* Form Fields */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4 text-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <span className="font-mono font-extrabold text-sm text-[#0b3d66]">{editPage.path}</span>
                <a
                  href={`https://hubeienergy.ru${editPage.path}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] font-bold text-[#0b3d66] hover:underline inline-flex items-center gap-1"
                >
                  Открыть на сайте <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <label className="font-bold text-slate-700">Title (Заголовок страницы)</label>
                  <span
                    className={`font-mono text-[11px] font-bold ${
                      titleLen >= 40 && titleLen <= 75 ? 'text-emerald-600' : 'text-amber-600'
                    }`}
                  >
                    {titleLen} симв. (оптимум 45–70)
                  </span>
                </div>
                <input
                  type="text"
                  value={editPage.title}
                  onChange={(e) => setEditPage({ ...editPage, title: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-[#0b3d66]"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <label className="font-bold text-slate-700">Meta Description</label>
                  <span
                    className={`font-mono text-[11px] font-bold ${
                      descLen >= 100 && descLen <= 175 ? 'text-emerald-600' : 'text-amber-600'
                    }`}
                  >
                    {descLen} симв. (оптимум 120–165)
                  </span>
                </div>
                <textarea
                  rows={3}
                  value={editPage.description}
                  onChange={(e) => setEditPage({ ...editPage, description: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-[#0b3d66]"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Заголовок H1</label>
                  <input
                    type="text"
                    value={editPage.h1}
                    onChange={(e) => setEditPage({ ...editPage, h1: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Canonical URL</label>
                  <input
                    type="text"
                    value={editPage.canonical}
                    onChange={(e) => setEditPage({ ...editPage, canonical: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono text-[11px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Индексация (robots)</label>
                  <select
                    value={editPage.robots}
                    onChange={(e) => setEditPage({ ...editPage, robots: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl font-semibold"
                  >
                    <option value="index, follow">index, follow (Открыта)</option>
                    <option value="noindex, follow">noindex, follow (Скрыта)</option>
                    <option value="noindex, nofollow">noindex, nofollow (Закрыта)</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Приоритет Sitemap</label>
                  <input
                    type="number"
                    step="0.05"
                    min="0.1"
                    max="1.0"
                    value={editPage.sitemap_priority}
                    onChange={(e) => setEditPage({ ...editPage, sitemap_priority: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Частота (changefreq)</label>
                  <select
                    value={editPage.sitemap_changefreq}
                    onChange={(e) => setEditPage({ ...editPage, sitemap_changefreq: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  >
                    <option value="daily">daily</option>
                    <option value="weekly">weekly</option>
                    <option value="monthly">monthly</option>
                    <option value="yearly">yearly</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <label className="inline-flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editPage.sitemap_include)}
                    onChange={(e) => setEditPage({ ...editPage, sitemap_include: e.target.checked ? 1 : 0 })}
                    className="rounded border-slate-300"
                  />
                  Включать страницу в sitemap.xml
                </label>

                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSavePage}
                  className="inline-flex items-center gap-1.5 bg-[#0b3d66] hover:bg-navy-dark text-white px-5 py-2.5 rounded-xl font-bold cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  {saving ? 'Сохранение...' : 'Сохранить страницу'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 2: GLOBAL SEO & VERIFICATION */}
      {!loading && subTab === 'global' && globalCfg && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-5 text-xs max-w-4xl">
          <h2 className="text-sm font-extrabold text-[#072640] flex items-center gap-2">
            <Globe className="w-4 h-4 text-[#0b3d66]" /> Глобальные SEO-параметры и коды подтверждения прав
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Название сайта (site_name)</label>
              <input
                type="text"
                value={globalCfg.site_name}
                onChange={(e) => setGlobalCfg({ ...globalCfg, site_name: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">ID счётчика Яндекс.Метрики</label>
              <input
                type="number"
                value={globalCfg.metrika_counter_id}
                onChange={(e) => setGlobalCfg({ ...globalCfg, metrika_counter_id: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">
                Яндекс.Вебмастер (код <code>yandex-verification</code>)
              </label>
              <input
                type="text"
                placeholder="Вставьте значение content из мета-тега Яндекса"
                value={globalCfg.yandex_verification}
                onChange={(e) => setGlobalCfg({ ...globalCfg, yandex_verification: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">
                Google Search Console (код <code>google-site-verification</code>)
              </label>
              <input
                type="text"
                placeholder="Вставьте значение content из Google Search Console"
                value={globalCfg.google_verification}
                onChange={(e) => setGlobalCfg({ ...globalCfg, google_verification: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Организация (Schema.org)</label>
              <input
                type="text"
                value={globalCfg.org_name}
                onChange={(e) => setGlobalCfg({ ...globalCfg, org_name: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Телефон / Email (Schema.org)</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={globalCfg.org_phone}
                  onChange={(e) => setGlobalCfg({ ...globalCfg, org_phone: e.target.value })}
                  className="px-3 py-2 border border-slate-300 rounded-xl"
                />
                <input
                  type="text"
                  value={globalCfg.org_email}
                  onChange={(e) => setGlobalCfg({ ...globalCfg, org_email: e.target.value })}
                  className="px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveGlobal}
              className="inline-flex items-center gap-1.5 bg-[#0b3d66] text-white px-5 py-2.5 rounded-xl font-bold cursor-pointer"
            >
              <Save className="w-4 h-4" /> Сохранить глобальные настройки
            </button>
          </div>
        </div>
      )}

      {/* SUBTAB 3: ROBOTS.TXT & SITEMAP.XML */}
      {!loading && subTab === 'robots' && globalCfg && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-[#072640] flex items-center gap-1.5">
                <FileCode2 className="w-4 h-4 text-[#0b3d66]" /> Редактор robots.txt
              </h2>
              <a
                href="https://hubeienergy.ru/robots.txt"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] font-bold text-[#0b3d66] hover:underline inline-flex items-center gap-1"
              >
                Открыть живой файл <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            <textarea
              rows={18}
              value={globalCfg.robots_txt}
              onChange={(e) => setGlobalCfg({ ...globalCfg, robots_txt: e.target.value })}
              className="w-full p-3 border border-slate-300 rounded-xl font-mono text-[11px] bg-slate-50 leading-relaxed"
            />
            <div className="flex justify-end">
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveGlobal}
                className="inline-flex items-center gap-1.5 bg-[#0b3d66] text-white px-4 py-2 rounded-xl font-bold cursor-pointer"
              >
                <Save className="w-4 h-4" /> Сохранить robots.txt
              </button>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-[#072640]">Автогенерируемый sitemap.xml</h2>
              <a
                href="https://hubeienergy.ru/sitemap.xml"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] font-bold text-[#0b3d66] hover:underline inline-flex items-center gap-1"
              >
                Открыть живой XML <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            <pre className="w-full h-[340px] overflow-auto p-3 border border-slate-200 rounded-xl font-mono text-[10px] bg-slate-900 text-emerald-300">
              {sitemapPreview}
            </pre>
            <p className="text-[11px] text-slate-500">
              Файл формируется автоматически из всех активных страниц (вкладка «Мета-теги страниц») при нажатии «Применить SEO на сайте».
            </p>
          </div>
        </div>
      )}

      {/* SUBTAB 4: SEO AUDITOR */}
      {!loading && subTab === 'audit' && audit && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-4">
              <div
                className={`w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-black ${
                  audit.score >= 85
                    ? 'bg-emerald-100 text-emerald-800'
                    : audit.score >= 60
                      ? 'bg-amber-100 text-amber-900'
                      : 'bg-rose-100 text-rose-800'
                }`}
              >
                {audit.score}
              </div>
              <div>
                <h2 className="text-base font-extrabold text-[#072640]">Оценка SEO-здоровья сайта: {audit.score} / 100</h2>
                <p className="text-xs text-slate-500">
                  Проверено страниц: {audit.checkedPages} · Ошибок: {audit.errors} · Предупреждений: {audit.warnings}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleRunAudit}
              className="inline-flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Повторить аудит
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
            <div className="space-y-2">
              <h3 className="font-extrabold text-emerald-800">Успешные проверки</h3>
              {audit.passed.map((ok, i) => (
                <div key={i} className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{ok}</span>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <h3 className="font-extrabold text-[#072640]">Рекомендации и замечания ({audit.issues.length})</h3>
              {audit.issues.length === 0 ? (
                <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 font-bold">Замечаний не обнаружено!</div>
              ) : (
                audit.issues.map((iss, i) => (
                  <div
                    key={i}
                    className={`p-2.5 rounded-xl border flex items-start gap-2 ${
                      iss.severity === 'error'
                        ? 'bg-rose-50 border-rose-200 text-rose-800'
                        : iss.severity === 'warning'
                          ? 'bg-amber-50 border-amber-200 text-amber-900'
                          : 'bg-sky-50 border-sky-200 text-sky-900'
                    }`}
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-mono font-bold mr-1.5">[{iss.scope}]</span>
                      <span>{iss.message}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
