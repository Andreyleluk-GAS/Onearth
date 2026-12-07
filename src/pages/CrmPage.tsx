import React, { useState, useEffect } from 'react';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Database,
  Download,
  ExternalLink,
  Inbox,
  Key,
  Layers,
  Lock,
  LogOut,
  Mail,
  Save,
  Search,
  Send,
  Settings,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import { crmApi, CrmSettingsData } from '../services/crmApi';
import { TRANSFORMER_CATEGORIES } from '../data/transformerCatalog';
import { CrmAnalyticsTab } from '../components/crm/CrmAnalyticsTab';
import { CrmLeadsTab } from '../components/crm/CrmLeadsTab';
import { CrmSeoTab } from '../components/crm/CrmSeoTab';

interface Props {
  onNavigate: (path: string) => void;
  onLogout: () => void;
}

type TabType = 'analytics' | 'leads' | 'seo' | 'catalog' | 'settings';

export const CrmPage: React.FC<Props> = ({ onNavigate, onLogout }) => {
  const [activeTab, setActiveTab] = useState<TabType>('analytics');
  const [unreadLeads, setUnreadLeads] = useState<number>(0);

  // Catalog real stats
  const [catStats, setCatStats] = useState<{
    viewsBySlug: Record<string, number>;
    leadsBySlug: Record<string, number>;
  }>({ viewsBySlug: {}, leadsBySlug: {} });

  // Settings state
  const [settings, setSettings] = useState<CrmSettingsData | null>(null);
  const [smtpPassword, setSmtpPassword] = useState('');
  const [metrikaToken, setMetrikaToken] = useState('');
  const [yandexClientId, setYandexClientId] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);
  const [testingEmail, setTestingEmail] = useState(false);
  const [settingsMsg, setSettingsMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Change Password state
  const [curPass, setCurPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [passMsg, setPassMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [changingPass, setChangingPass] = useState(false);

  const currentUser = crmApi.getCurrentUser() || { name: 'Рустам', login: 'Rustam', role: 'Администратор' };

  useEffect(() => {
    crmApi
      .listLeads()
      .then((res) => setUnreadLeads(res.unreadCount))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (activeTab === 'catalog') {
      crmApi.getCatalogStats().then(setCatStats).catch(() => {});
    }
    if (activeTab === 'settings') {
      crmApi.getSettings().then(setSettings).catch(() => {});
    }
  }, [activeTab]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSavingSettings(true);
    setSettingsMsg(null);
    try {
      const payload: Record<string, any> = {
        notify_email_enabled: settings.notify_email_enabled,
        notify_email_to: settings.notify_email_to,
        smtp_host: settings.smtp_host,
        smtp_port: settings.smtp_port,
        smtp_security: settings.smtp_security,
        smtp_user: settings.smtp_user,
        smtp_from: settings.smtp_from,
        metrika_counter_id: settings.metrika_counter_id,
      };
      if (smtpPassword.trim()) payload.smtp_password = smtpPassword.trim();
      if (metrikaToken.trim()) payload.metrika_oauth_token = metrikaToken.trim();
      const updated = await crmApi.updateSettings(payload);
      setSettings(updated);
      setSmtpPassword('');
      setMetrikaToken('');
      setSettingsMsg({ type: 'ok', text: 'Настройки успешно сохранены на сервере.' });
    } catch (err: any) {
      setSettingsMsg({ type: 'err', text: err?.message || 'Ошибка сохранения настроек.' });
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSendTestEmail = async () => {
    setTestingEmail(true);
    setSettingsMsg(null);
    try {
      const res = await crmApi.sendTestEmail();
      if (res.status === 'sent') {
        setSettingsMsg({ type: 'ok', text: `Тестовое письмо отправлено на ${res.recipient} (${res.detail})` });
      } else {
        setSettingsMsg({ type: 'err', text: `Статус: ${res.status} — ${res.detail}` });
      }
      const updated = await crmApi.getSettings();
      setSettings(updated);
    } catch (err: any) {
      setSettingsMsg({ type: 'err', text: err?.message || 'Ошибка отправки тестового письма.' });
    } finally {
      setTestingEmail(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassMsg(null);
    if (newPass.length < 6) {
      setPassMsg({ type: 'err', text: 'Новый пароль должен содержать минимум 6 символов.' });
      return;
    }
    if (newPass !== confirmPass) {
      setPassMsg({ type: 'err', text: 'Новый пароль и подтверждение не совпадают.' });
      return;
    }
    setChangingPass(true);
    try {
      const msg = await crmApi.changePassword(curPass, newPass);
      setCurPass('');
      setNewPass('');
      setConfirmPass('');
      setPassMsg({ type: 'ok', text: msg });
    } catch (err: any) {
      setPassMsg({ type: 'err', text: err?.message || 'Не удалось изменить пароль.' });
    } finally {
      setChangingPass(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f7fb] text-slate-800 flex flex-col font-sans">
      {/* Top Admin Header */}
      <header className="sticky top-0 z-40 bg-[#072640] text-white border-b border-white/10 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#e6a417] text-[#072640] flex items-center justify-center font-black text-sm shadow-sm">
              HO
            </div>
            <div>
              <div className="text-sm font-extrabold tracking-tight flex items-center gap-2">
                <span>Hubei Energy CRM</span>
                <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 px-2 py-0.5 rounded-full font-bold">
                  LIVE DB
                </span>
              </div>
              <div className="text-[11px] text-slate-300 hidden sm:block">
                Аналитика, Заявки и SEO · hubeienergy.ru
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="text-xs font-bold text-slate-200 hover:text-white bg-white/10 hover:bg-white/15 px-3 py-1.5 rounded-xl transition-colors cursor-pointer"
            >
              На сайт →
            </button>
            <div className="hidden md:flex items-center gap-2 bg-white/10 px-3 py-1.5 rounded-xl text-xs">
              <ShieldCheck className="w-4 h-4 text-[#e6a417]" />
              <span className="font-bold">{currentUser.login}</span>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border border-rose-400/30 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Выйти</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-[#0b3d66] border-t border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center gap-1 overflow-x-auto">
            {(
              [
                ['analytics', 'Аналитика и Метрика', BarChart3],
                ['leads', 'Заявки с сайта', Inbox],
                ['seo', 'SEO-настройки', Search],
                ['catalog', 'Каталог', Layers],
                ['settings', 'Настройки', Settings],
              ] as const
            ).map(([key, label, Icon]) => {
              const active = activeTab === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveTab(key)}
                  className={`inline-flex items-center gap-2 px-4 py-3 text-xs font-bold border-b-2 transition-all whitespace-nowrap cursor-pointer ${
                    active
                      ? 'border-[#e6a417] text-white bg-white/10'
                      : 'border-transparent text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{label}</span>
                  {key === 'leads' && unreadLeads > 0 && (
                    <span className="bg-rose-500 text-white text-[10px] font-black px-1.5 py-0.5 rounded-full">
                      {unreadLeads}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 flex-1">
        {activeTab === 'analytics' && <CrmAnalyticsTab onOpenSettings={() => setActiveTab('settings')} />}

        {activeTab === 'leads' && <CrmLeadsTab onUnreadChange={setUnreadLeads} />}

        {activeTab === 'seo' && <CrmSeoTab />}

        {/* CATALOG TAB WITH REAL DB STATS */}
        {activeTab === 'catalog' && (
          <div className="space-y-6 animate-fadeIn">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
              <div>
                <h1 className="text-xl font-extrabold text-[#072640] flex items-center gap-2">
                  <Layers className="w-6 h-6 text-[#e6a417]" />
                  <span>Каталог оборудования и реальный спрос</span>
                </h1>
                <p className="text-xs text-slate-500 mt-1">
                  Реальное число просмотров карточек и заявок по категориям из БД сервера
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/katalog')}
                className="bg-[#0b3d66] text-white px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
              >
                Публичный каталог →
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {TRANSFORMER_CATEGORIES.map((cat, idx) => (
                <div
                  key={cat.id}
                  className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden flex flex-col justify-between"
                >
                  <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                    <span className="bg-[#0b3d66] text-white text-[10px] font-bold px-2 py-0.5 rounded">
                      № {idx + 1} · {cat.seriesCode}
                    </span>
                    <span className="text-xs font-bold text-[#e6a417] uppercase">{cat.voltageClass} кВ</span>
                  </div>
                  <div className="p-4 flex gap-4 items-center">
                    <img
                      src={cat.image}
                      alt={cat.imageAlt || cat.title}
                      className="w-20 h-20 object-contain shrink-0 bg-slate-50 rounded-xl p-1 border border-slate-200"
                    />
                    <div className="space-y-1">
                      <h4 className="text-xs font-bold text-[#072640] line-clamp-2">{cat.title}</h4>
                      <div className="flex gap-3 text-[11px] pt-1">
                        <span className="text-slate-600">
                          Просмотры: <strong>{catStats.viewsBySlug[cat.slug] || 0}</strong>
                        </span>
                        <span className="text-emerald-700">
                          Заявки: <strong>{catStats.leadsBySlug[cat.slug] || 0}</strong>
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="p-3.5 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-[11px] text-slate-500">Регулирование: {cat.regulationType}</span>
                    <button
                      type="button"
                      onClick={() => onNavigate(`/katalog/${cat.slug}`)}
                      className="text-[#0b3d66] font-bold hover:underline flex items-center gap-1 text-xs cursor-pointer"
                    >
                      Карточка <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SETTINGS & SECURITY TAB */}
        {activeTab === 'settings' && (
          <div className="space-y-6 animate-fadeIn max-w-4xl">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <h1 className="text-xl font-extrabold text-[#072640] flex items-center gap-2">
                <Settings className="w-6 h-6 text-[#0b3d66]" />
                <span>Настройки, уведомления и безопасность CRM</span>
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                Смена пароля администратора, почтовые уведомления на info@hubeienergy.ru, OAuth-токен Яндекс.Метрики и бэкапы SQLite БД
              </p>
            </div>

            {/* 1. Change Password */}
            <form
              onSubmit={handleChangePassword}
              className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4 text-xs"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-[#072640] flex items-center gap-2">
                  <Lock className="w-4 h-4 text-emerald-600" />
                  <span>Учётная запись и смена пароля ({currentUser.login})</span>
                </h2>
                <span className="text-[11px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full font-bold">
                  Серверная защита scrypt + HMAC
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-slate-600 block mb-1">Текущий пароль</label>
                  <input
                    type="password"
                    required
                    value={curPass}
                    onChange={(e) => setCurPass(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-600 block mb-1">Новый пароль (от 6 симв.)</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPass}
                    onChange={(e) => setNewPass(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-600 block mb-1">Повторите новый пароль</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={confirmPass}
                    onChange={(e) => setConfirmPass(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
              </div>

              {passMsg && (
                <div
                  className={`p-3 rounded-xl border font-bold flex items-center gap-2 ${
                    passMsg.type === 'ok'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}
                >
                  {passMsg.type === 'ok' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                  <span>{passMsg.text}</span>
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={changingPass}
                  className="bg-[#0b3d66] hover:bg-navy-dark text-white px-5 py-2 rounded-xl font-bold cursor-pointer"
                >
                  {changingPass ? 'Обновление...' : 'Изменить пароль'}
                </button>
              </div>
            </form>

            {/* 2. Email Notifications & Yandex Metrika API */}
            {settings && (
              <form
                onSubmit={handleSaveSettings}
                className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6 text-xs"
              >
                {/* Email Notifications to info@hubeienergy.ru */}
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-sm font-extrabold text-[#072640] flex items-center gap-2">
                      <Mail className="w-4 h-4 text-[#e6a417]" />
                      <span>Уведомления о новых заявках на почту (SMTP)</span>
                    </h2>
                    <label className="inline-flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.notify_email_enabled}
                        onChange={(e) => setSettings({ ...settings, notify_email_enabled: e.target.checked })}
                        className="rounded border-slate-300"
                      />
                      Отправлять письма при каждой заявке
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="font-bold text-slate-600 block mb-1">Получатель уведомлений (Email)</label>
                      <input
                        type="email"
                        value={settings.notify_email_to}
                        onChange={(e) => setSettings({ ...settings, notify_email_to: e.target.value })}
                        placeholder="info@hubeienergy.ru"
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl font-semibold"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-slate-600 block mb-1">От кого (SMTP From)</label>
                      <input
                        type="email"
                        value={settings.smtp_from}
                        onChange={(e) => setSettings({ ...settings, smtp_from: e.target.value })}
                        placeholder="info@hubeienergy.ru"
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-slate-600 block mb-1">SMTP-сервер (например, smtp.yandex.ru / smtp.mail.ru)</label>
                      <input
                        type="text"
                        value={settings.smtp_host}
                        onChange={(e) => setSettings({ ...settings, smtp_host: e.target.value })}
                        placeholder="smtp.yandex.ru"
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="font-bold text-slate-600 block mb-1">Порт</label>
                        <input
                          type="text"
                          value={settings.smtp_port}
                          onChange={(e) => setSettings({ ...settings, smtp_port: e.target.value })}
                          className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-slate-600 block mb-1">Шифрование</label>
                        <select
                          value={settings.smtp_security}
                          onChange={(e) =>
                            setSettings({ ...settings, smtp_security: e.target.value as 'ssl' | 'starttls' | 'none' })
                          }
                          className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                        >
                          <option value="ssl">SSL (465)</option>
                          <option value="starttls">STARTTLS (587)</option>
                          <option value="none">Без шифрования</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="font-bold text-slate-600 block mb-1">SMTP Логин</label>
                      <input
                        type="text"
                        value={settings.smtp_user}
                        onChange={(e) => setSettings({ ...settings, smtp_user: e.target.value })}
                        placeholder="your-mailbox@yandex.ru"
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-slate-600 block mb-1">
                        SMTP Пароль приложения {settings.smtp_password_set && <span className="text-emerald-600">(установлен)</span>}
                      </label>
                      <input
                        type="password"
                        value={smtpPassword}
                        onChange={(e) => setSmtpPassword(e.target.value)}
                        placeholder={settings.smtp_password_set ? 'Оставьте пустым, чтобы не менять' : 'Введите пароль SMTP'}
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                      />
                    </div>
                  </div>
                </div>

                {/* Yandex Metrika Server Token */}
                <div className="pt-5 border-t border-slate-100 space-y-3">
                  <h2 className="text-sm font-extrabold text-[#072640] flex items-center gap-2">
                    <Key className="w-4 h-4 text-amber-600" />
                    <span>Яндекс.Метрика Reporting API v1 (серверное хранение токена)</span>
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="font-bold text-slate-600 block mb-1">ID счётчика</label>
                      <input
                        type="number"
                        value={settings.metrika_counter_id}
                        onChange={(e) => setSettings({ ...settings, metrika_counter_id: Number(e.target.value) })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="font-bold text-slate-600 block mb-1">
                        OAuth-токен Яндекса{' '}
                        {settings.metrika_oauth_token_set ? (
                          <span className="text-emerald-600">(сохранён на сервере)</span>
                        ) : (
                          <span className="text-amber-600">(не задан)</span>
                        )}
                      </label>
                      <input
                        type="password"
                        value={metrikaToken}
                        onChange={(e) => setMetrikaToken(e.target.value)}
                        placeholder={
                          settings.metrika_oauth_token_set
                            ? '•••••••••••• (введите новый токен для замены)'
                            : 'Вставьте OAuth-токен y0_...'
                        }
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono"
                      />
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5 text-[11px] text-slate-600">
                    <div className="font-bold text-[#072640]">Как получить OAuth-токен Яндекса (за 1 минуту):</div>
                    <ol className="list-decimal pl-4 space-y-1">
                      <li>
                        Откройте{' '}
                        <a
                          href="https://oauth.yandex.ru/client/new"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#0b3d66] font-bold hover:underline inline-flex items-center gap-0.5"
                        >
                          oauth.yandex.ru/client/new <ExternalLink className="w-3 h-3" />
                        </a>{' '}
                        (под тем Яндекс-аккаунтом, где создан счётчик <code>{settings.metrika_counter_id}</code>).
                      </li>
                      <li>
                        Название: <code>Hubei CRM</code> → Платформа: <strong>Веб-сервисы</strong> → нажмите{' '}
                        <strong>«Подставить URL для отладки»</strong> → в «Доступ к данным» добавьте{' '}
                        <code>metrika:read</code> → <strong>«Создать приложение»</strong>.
                      </li>
                      <li>Скопируйте <strong>ClientID</strong> созданного приложения и вставьте сюда:</li>
                    </ol>
                    <div className="flex flex-col sm:flex-row gap-2 pt-1">
                      <input
                        type="text"
                        value={yandexClientId}
                        onChange={(e) => setYandexClientId(e.target.value.trim())}
                        placeholder="Вставьте ваш ClientID из Яндекс OAuth..."
                        className="flex-1 px-3 py-1.5 bg-white border border-slate-300 rounded-lg font-mono text-[11px]"
                      />
                      {yandexClientId ? (
                        <a
                          href={`https://oauth.yandex.ru/authorize?response_type=token&client_id=${encodeURIComponent(yandexClientId)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-1.5 bg-[#e6a417] hover:bg-[#d2930f] text-[#072640] px-3.5 py-1.5 rounded-lg font-extrabold shrink-0"
                        >
                          Получить токен → <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="inline-flex items-center justify-center bg-slate-200 text-slate-500 px-3.5 py-1.5 rounded-lg font-bold shrink-0">
                          Введите ClientID
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      После подтверждения доступа Яндекс выдаст токен (начинается на <code>y0_...</code> или{' '}
                      <code>y3_...</code>) — вставьте его в поле выше и нажмите «Сохранить настройки».
                    </div>
                  </div>
                </div>

                {settingsMsg && (
                  <div
                    className={`p-3 rounded-xl border font-bold flex items-center gap-2 ${
                      settingsMsg.type === 'ok'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-rose-50 border-rose-200 text-rose-800'
                    }`}
                  >
                    {settingsMsg.type === 'ok' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                    <span>{settingsMsg.text}</span>
                  </div>
                )}

                <div className="flex flex-wrap justify-between items-center gap-3 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    disabled={testingEmail}
                    onClick={handleSendTestEmail}
                    className="inline-flex items-center gap-1.5 bg-amber-100 hover:bg-amber-200 text-amber-950 px-4 py-2 rounded-xl font-bold cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {testingEmail ? 'Отправка...' : `Отправить тест на ${settings.notify_email_to}`}
                  </button>

                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="inline-flex items-center gap-1.5 bg-[#0b3d66] hover:bg-navy-dark text-white px-5 py-2.5 rounded-xl font-bold cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    {savingSettings ? 'Сохранение...' : 'Сохранить настройки'}
                  </button>
                </div>

                {/* Email Delivery Logs */}
                {settings.email_logs.length > 0 && (
                  <div className="pt-4 border-t border-slate-100">
                    <h3 className="font-extrabold text-[#072640] mb-2">Журнал отправки Email-уведомлений</h3>
                    <div className="max-h-40 overflow-y-auto space-y-1.5">
                      {settings.email_logs.map((log) => (
                        <div
                          key={log.id}
                          className="flex flex-wrap items-center justify-between gap-2 p-2 rounded-lg bg-slate-50 border border-slate-200 text-[11px]"
                        >
                          <span className="font-mono text-slate-500">{log.created_at.replace('T', ' ').slice(0, 16)}</span>
                          <span className="font-bold text-[#0b3d66]">{log.lead_id}</span>
                          <span className="text-slate-700">{log.recipient}</span>
                          <span
                            className={`px-2 py-0.5 rounded font-bold ${
                              log.status === 'sent'
                                ? 'bg-emerald-100 text-emerald-800'
                                : log.status === 'skipped_no_smtp'
                                  ? 'bg-amber-100 text-amber-900'
                                  : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {log.status}
                          </span>
                          <span className="text-slate-500 truncate max-w-xs">{log.detail}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </form>
            )}

            {/* 3. Database & Backups */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-3 text-xs">
              <h2 className="text-sm font-extrabold text-[#072640] flex items-center gap-2">
                <Database className="w-4 h-4 text-[#0b3d66]" />
                <span>База данных SQLite и резервное копирование</span>
              </h2>
              <p className="text-slate-600">
                Хранилище сервера: <code>/var/lib/hubei-crm/crm.db</code>
                {settings ? ` (текущий размер: ${settings.db_size_kb} КБ)` : ''}. Ежедневные автобэкапы сохраняются в{' '}
                <code>/var/lib/hubei-crm/backups/</code>.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <a
                  href={crmApi.getDbBackupUrl()}
                  className="inline-flex items-center gap-1.5 bg-[#0b3d66] text-white px-4 py-2 rounded-xl font-bold"
                >
                  <Download className="w-4 h-4" /> Скачать копию БД (.db)
                </a>
                <a
                  href={crmApi.getCsvExportUrl()}
                  className="inline-flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 px-4 py-2 rounded-xl font-bold"
                >
                  <Download className="w-4 h-4" /> Экспорт всех заявок (.csv)
                </a>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
