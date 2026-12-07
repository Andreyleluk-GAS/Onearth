import React, { useState, useEffect, useCallback } from 'react';
import {
  Building2,
  Download,
  Inbox,
  Mail,
  MessageSquare,
  Paperclip,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
  LayoutGrid,
  List,
  Clock,
  MapPin,
} from 'lucide-react';
import { crmApi, CrmLead } from '../../services/crmApi';
import { TRANSFORMER_CATEGORIES } from '../../data/transformerCatalog';

interface Props {
  onUnreadChange: (count: number) => void;
}

const STATUSES: Array<{ key: CrmLead['status']; label: string; color: string; bg: string }> = [
  { key: 'new', label: 'Новая', color: 'text-rose-800', bg: 'bg-rose-100 border-rose-200' },
  { key: 'in_progress', label: 'В работе', color: 'text-amber-900', bg: 'bg-amber-100 border-amber-200' },
  { key: 'quote_sent', label: 'КП отправлено', color: 'text-sky-900', bg: 'bg-sky-100 border-sky-200' },
  { key: 'contract', label: 'Договор', color: 'text-emerald-900', bg: 'bg-emerald-100 border-emerald-200' },
  { key: 'archived', label: 'Архив', color: 'text-slate-700', bg: 'bg-slate-100 border-slate-200' },
];

const PRIORITY_LABELS: Record<CrmLead['priority'], { label: string; cls: string }> = {
  low: { label: 'Низкий', cls: 'bg-slate-100 text-slate-600' },
  normal: { label: 'Обычный', cls: 'bg-sky-50 text-sky-700' },
  high: { label: 'Высокий', cls: 'bg-amber-100 text-amber-900' },
  urgent: { label: 'Срочно', cls: 'bg-rose-100 text-rose-800' },
};

const SOURCE_LABELS: Record<string, string> = {
  catalog_card: 'Карточка / КП',
  configurator_tz: 'Конфигуратор по ТЗ',
  calculator_tr: 'Калькулятор CAD',
  kontakty: 'Страница «Контакты»',
  header_rfq: 'Кнопка в шапке',
  manual: 'Создана вручную',
};

export const CrmLeadsTab: React.FC<Props> = ({ onUnreadChange }) => {
  const [leads, setLeads] = useState<CrmLead[]>([]);
  const [demoCount, setDemoCount] = useState<number>(0);
  const [statusCounts, setStatusCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState<boolean>(true);
  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('table');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [search, setSearch] = useState<string>('');
  const [hideDemo, setHideDemo] = useState<boolean>(false);

  // Selected Lead Drawer
  const [selectedLead, setSelectedLead] = useState<CrmLead | null>(null);
  const [noteText, setNoteText] = useState<string>('');
  const [editDealAmount, setEditDealAmount] = useState<string>('');
  const [editPriority, setEditPriority] = useState<CrmLead['priority']>('normal');
  const [editComment, setEditComment] = useState<string>('');
  const [savingLead, setSavingLead] = useState<boolean>(false);

  // Manual Lead Modal
  const [isAddOpen, setIsAddOpen] = useState<boolean>(false);
  const [newCompany, setNewCompany] = useState('');
  const [newInn, setNewInn] = useState('');
  const [newContact, setNewContact] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newCategorySlug, setNewCategorySlug] = useState('suhie-litaya-10kv');
  const [newPower, setNewPower] = useState('1000');
  const [newComment, setNewComment] = useState('');

  const loadLeads = useCallback(async () => {
    setLoading(true);
    try {
      const res = await crmApi.listLeads({
        status: statusFilter,
        search: search.trim() || undefined,
        include_demo: !hideDemo,
      });
      setLeads(res.leads);
      setDemoCount(res.demoCount);
      setStatusCounts(res.statusCounts);
      onUnreadChange(res.unreadCount);
    } catch {
      // handled in UI
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, hideDemo, onUnreadChange]);

  useEffect(() => {
    loadLeads();
    const timer = setInterval(loadLeads, 30000);
    return () => clearInterval(timer);
  }, [loadLeads]);

  const openLeadDetail = async (id: string) => {
    try {
      const res = await crmApi.getLead(id);
      setSelectedLead(res.lead);
      setEditDealAmount(res.lead.deal_amount || '');
      setEditPriority(res.lead.priority || 'normal');
      setEditComment(res.lead.comment || '');
      loadLeads();
    } catch (err: any) {
      alert(err?.message || 'Не удалось загрузить заявку');
    }
  };

  const handleStatusChange = async (id: string, status: CrmLead['status']) => {
    try {
      const res = await crmApi.updateLead(id, { status });
      if (selectedLead?.id === id) setSelectedLead(res.lead);
      loadLeads();
    } catch (err: any) {
      alert(err?.message || 'Ошибка обновления статуса');
    }
  };

  const handleSaveDetails = async () => {
    if (!selectedLead) return;
    setSavingLead(true);
    try {
      const res = await crmApi.updateLead(selectedLead.id, {
        deal_amount: editDealAmount,
        priority: editPriority,
        comment: editComment,
      });
      setSelectedLead(res.lead);
      loadLeads();
    } catch (err: any) {
      alert(err?.message || 'Ошибка сохранения');
    } finally {
      setSavingLead(false);
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead || !noteText.trim()) return;
    try {
      const res = await crmApi.addLeadNote(selectedLead.id, noteText.trim());
      setSelectedLead(res.lead);
      setNoteText('');
    } catch (err: any) {
      alert(err?.message || 'Не удалось добавить заметку');
    }
  };

  const handleDeleteLead = async (id: string) => {
    if (!window.confirm(`Удалить заявку ${id} из базы данных?`)) return;
    try {
      await crmApi.deleteLead(id);
      if (selectedLead?.id === id) setSelectedLead(null);
      loadLeads();
    } catch (err: any) {
      alert(err?.message || 'Ошибка удаления');
    }
  };

  const handleClearDemo = async () => {
    if (!window.confirm('Удалить все демонстрационные (DEMO) заявки из базы данных?')) return;
    try {
      await crmApi.clearDemoLeads();
      setSelectedLead(null);
      loadLeads();
    } catch (err: any) {
      alert(err?.message || 'Ошибка удаления DEMO-заявок');
    }
  };

  const handleCreateManual = async (e: React.FormEvent) => {
    e.preventDefault();
    const cat = TRANSFORMER_CATEGORIES.find((c) => c.slug === newCategorySlug);
    try {
      await crmApi.createManualLead({
        company_name: newCompany.trim() || 'Без названия',
        inn: newInn.trim(),
        contact_name: newContact.trim() || 'Контактное лицо',
        phone: newPhone.trim() || 'Не указан',
        email: newEmail.trim() || 'Не указан',
        category_title: cat?.title || 'Силовой трансформатор',
        category_slug: newCategorySlug,
        power_kva: newPower,
        voltage_hv: cat?.voltageHV || '10 кВ',
        voltage_lv: cat?.voltageLV || '0,4 кВ',
        comment: newComment.trim(),
      });
      setIsAddOpen(false);
      setNewCompany('');
      setNewInn('');
      setNewContact('');
      setNewPhone('');
      setNewEmail('');
      setNewComment('');
      loadLeads();
    } catch (err: any) {
      alert(err?.message || 'Ошибка создания заявки');
    }
  };

  return (
    <div className="space-y-5 animate-fadeIn">
      {/* Header & Controls */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-extrabold text-[#072640] flex items-center gap-2">
              <Inbox className="w-6 h-6 text-[#0b3d66]" />
              <span>Заявки с сайта (Реальная БД SQLite)</span>
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Все обращения из форм КП, ТЗ, контактов и калькулятора сохраняются на сервере VPS с уведомлением на info@hubeienergy.ru
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-bold">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`px-2.5 py-1.5 rounded-lg flex items-center gap-1 cursor-pointer ${
                  viewMode === 'table' ? 'bg-white text-[#0b3d66] shadow-xs' : 'text-slate-600'
                }`}
              >
                <List className="w-3.5 h-3.5" /> Таблица
              </button>
              <button
                type="button"
                onClick={() => setViewMode('kanban')}
                className={`px-2.5 py-1.5 rounded-lg flex items-center gap-1 cursor-pointer ${
                  viewMode === 'kanban' ? 'bg-white text-[#0b3d66] shadow-xs' : 'text-slate-600'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" /> Канбан
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsAddOpen(true)}
              className="inline-flex items-center gap-1.5 bg-[#0b3d66] hover:bg-navy-dark text-white px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Добавить заявку
            </button>

            <a
              href={crmApi.getCsvExportUrl()}
              className="inline-flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 px-3.5 py-2 rounded-xl text-xs font-bold"
            >
              <Download className="w-3.5 h-3.5" /> CSV
            </a>

            <button
              type="button"
              onClick={loadLeads}
              className="inline-flex items-center gap-1 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 px-3 py-2 rounded-xl text-xs font-bold cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer border ${
                statusFilter === 'all'
                  ? 'bg-[#0b3d66] text-white border-[#0b3d66]'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              Все ({Object.values(statusCounts).reduce((a, b) => a + b, 0)})
            </button>
            {STATUSES.map((s) => (
              <button
                key={s.key}
                type="button"
                onClick={() => setStatusFilter(s.key)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer border ${
                  statusFilter === s.key
                    ? 'bg-[#0b3d66] text-white border-[#0b3d66]'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {s.label} ({statusCounts[s.key] || 0})
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {demoCount > 0 && (
              <>
                <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hideDemo}
                    onChange={(e) => setHideDemo(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  Скрыть DEMO ({demoCount})
                </label>
                <button
                  type="button"
                  onClick={handleClearDemo}
                  className="text-[11px] font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-2.5 py-1 rounded-lg cursor-pointer"
                >
                  Очистить DEMO
                </button>
              </>
            )}

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Поиск по компании, тел., ID..."
                className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#0b3d66] outline-none w-56"
              />
            </div>
          </div>
        </div>
      </div>

      {/* VIEW MODE: TABLE */}
      {viewMode === 'table' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          {leads.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400">
              Заявок по выбранным фильтрам пока нет.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr className="text-left text-[11px] text-slate-500 uppercase">
                    <th className="py-3 px-4">ID / Дата</th>
                    <th className="py-3 px-3">Клиент / Контакты</th>
                    <th className="py-3 px-3">Оборудование / ТЗ</th>
                    <th className="py-3 px-3">Источник / UTM</th>
                    <th className="py-3 px-3">Статус</th>
                    <th className="py-3 px-4 text-right">Действия</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {leads.map((l) => (
                    <tr
                      key={l.id}
                      onClick={() => openLeadDetail(l.id)}
                      className={`hover:bg-slate-50 cursor-pointer transition-colors ${
                        l.is_read === 0 ? 'bg-amber-50/40' : ''
                      }`}
                    >
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          {l.is_read === 0 && <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />}
                          <span className="font-mono font-bold text-[#0b3d66]">{l.id}</span>
                          {l.is_demo === 1 && (
                            <span className="text-[9px] font-black bg-slate-200 text-slate-700 px-1.5 py-0.5 rounded">
                              DEMO
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {l.created_at.replace('T', ' ').slice(0, 16)}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-[#072640] flex items-center gap-1.5">
                          <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{l.company_name}</span>
                        </div>
                        <div className="text-[11px] text-slate-600 mt-0.5">{l.contact_name}</div>
                        <div className="flex flex-wrap gap-2 mt-1 text-[11px] text-slate-500">
                          <span className="inline-flex items-center gap-1">
                            <Phone className="w-3 h-3 text-emerald-600" /> {l.phone}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Mail className="w-3 h-3 text-sky-600" /> {l.email}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-3 max-w-xs">
                        <div className="font-semibold text-slate-800 line-clamp-1">{l.category_title}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {l.power_kva ? `${l.power_kva} кВА` : ''}
                          {l.voltage_hv ? ` · ${l.voltage_hv}` : ''}
                          {l.attachments && l.attachments.length > 0 && (
                            <span className="ml-2 inline-flex items-center gap-0.5 text-[#0b3d66] font-bold">
                              <Paperclip className="w-3 h-3" /> {l.attachments.length} файл(а)
                            </span>
                          )}
                        </div>
                        {l.comment && (
                          <div className="text-[11px] text-slate-400 line-clamp-1 mt-0.5">{l.comment}</div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-[11px]">
                        <div className="font-semibold text-slate-700">{SOURCE_LABELS[l.source] || l.source}</div>
                        {l.client_city && <div className="text-slate-400">{l.client_city}</div>}
                        {l.utm_source && (
                          <div className="text-[10px] text-sky-700 font-mono">
                            {l.utm_source} / {l.utm_campaign || '—'}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3" onClick={(e) => e.stopPropagation()}>
                        <select
                          value={l.status}
                          onChange={(e) => handleStatusChange(l.id, e.target.value as CrmLead['status'])}
                          className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white outline-none cursor-pointer"
                        >
                          {STATUSES.map((s) => (
                            <option key={s.key} value={s.key}>
                              {s.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => handleDeleteLead(l.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                          title="Удалить заявку"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* VIEW MODE: KANBAN */}
      {viewMode === 'kanban' && (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {STATUSES.map((col) => {
            const colLeads = leads.filter((l) => l.status === col.key);
            return (
              <div key={col.key} className="bg-slate-100/80 rounded-2xl p-3 border border-slate-200 space-y-2.5">
                <div className={`px-3 py-1.5 rounded-xl border text-xs font-extrabold flex justify-between ${col.bg} ${col.color}`}>
                  <span>{col.label}</span>
                  <span>{colLeads.length}</span>
                </div>
                <div className="space-y-2.5 min-h-[120px]">
                  {colLeads.map((l) => (
                    <div
                      key={l.id}
                      onClick={() => openLeadDetail(l.id)}
                      className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs hover:shadow-md transition-all cursor-pointer space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[10px] font-bold text-[#0b3d66]">{l.id}</span>
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${PRIORITY_LABELS[l.priority]?.cls}`}>
                          {PRIORITY_LABELS[l.priority]?.label}
                        </span>
                      </div>
                      <div className="text-xs font-bold text-[#072640] line-clamp-2">{l.company_name}</div>
                      <div className="text-[11px] text-slate-500">{l.phone}</div>
                      <div className="text-[10px] text-slate-400 line-clamp-1">
                        {l.power_kva ? `${l.power_kva} кВА · ` : ''}
                        {l.category_title}
                      </div>
                      {l.deal_amount && (
                        <div className="text-[11px] font-extrabold text-emerald-700 pt-1">{l.deal_amount}</div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* LEAD DETAIL SLIDE-OVER DRAWER */}
      {selectedLead && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex justify-end"
          onClick={() => setSelectedLead(null)}
        >
          <div
            className="w-full max-w-xl bg-white h-full overflow-y-auto shadow-2xl p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold bg-[#0b3d66] text-white px-2.5 py-0.5 rounded-lg">
                    {selectedLead.id}
                  </span>
                  {selectedLead.is_demo === 1 && (
                    <span className="text-[10px] font-black bg-amber-100 text-amber-900 px-2 py-0.5 rounded">
                      DEMO-ЗАЯВКА
                    </span>
                  )}
                </div>
                <h2 className="text-lg font-extrabold text-[#072640] mt-2">{selectedLead.company_name}</h2>
                <p className="text-xs text-slate-500">
                  {selectedLead.contact_name} · создана {selectedLead.created_at.replace('T', ' ').slice(0, 16)} UTC
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLead(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Contacts & Attribution */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] text-slate-400 block">Телефон</span>
                <a href={`tel:${selectedLead.phone}`} className="font-bold text-[#0b3d66] hover:underline">
                  {selectedLead.phone}
                </a>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] text-slate-400 block">Email</span>
                <a href={`mailto:${selectedLead.email}`} className="font-bold text-[#0b3d66] hover:underline break-all">
                  {selectedLead.email}
                </a>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 col-span-2">
                <span className="text-[10px] text-slate-400 block">Оборудование</span>
                <div className="font-bold text-slate-800">{selectedLead.category_title}</div>
                <div className="text-slate-600 mt-0.5">
                  Мощность: <strong>{selectedLead.power_kva || '—'}</strong> · ВН/НН:{' '}
                  <strong>
                    {selectedLead.voltage_hv || '—'} / {selectedLead.voltage_lv || '—'}
                  </strong>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 col-span-2 flex flex-wrap gap-3 text-[11px] text-slate-600">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  Город: <strong>{selectedLead.client_city || '—'}</strong>
                </span>
                <span>
                  Страница: <code className="bg-white px-1.5 py-0.5 rounded">{selectedLead.source_page || '/'}</code>
                </span>
                {selectedLead.utm_source && (
                  <span>
                    UTM: <strong>{selectedLead.utm_source} / {selectedLead.utm_campaign || '—'}</strong>
                  </span>
                )}
              </div>
            </div>

            {/* Attachments */}
            {selectedLead.attachments && selectedLead.attachments.length > 0 && (
              <div className="p-4 rounded-xl bg-sky-50 border border-sky-200 space-y-2">
                <div className="text-xs font-bold text-[#0b3d66] flex items-center gap-1.5">
                  <Paperclip className="w-4 h-4" /> Прикреплённые файлы ТЗ / схем:
                </div>
                {selectedLead.attachments.map((att) => (
                  <a
                    key={att.id}
                    href={crmApi.getAttachmentDownloadUrl(selectedLead.id, att.id)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between bg-white px-3 py-2 rounded-lg border border-sky-200 text-xs font-semibold text-[#0b3d66] hover:bg-sky-100"
                  >
                    <span className="truncate">{att.original_name}</span>
                    <span className="text-[10px] text-slate-500 ml-2 shrink-0">
                      {(att.size_bytes / 1024).toFixed(1)} КБ ↓
                    </span>
                  </a>
                ))}
              </div>
            )}

            {/* Editable Pipeline Fields */}
            <div className="p-4 rounded-xl border border-slate-200 space-y-3 text-xs">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-500 block mb-1">Статус</label>
                  <select
                    value={selectedLead.status}
                    onChange={(e) => handleStatusChange(selectedLead.id, e.target.value as CrmLead['status'])}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 font-bold"
                  >
                    {STATUSES.map((s) => (
                      <option key={s.key} value={s.key}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-500 block mb-1">Приоритет</label>
                  <select
                    value={editPriority}
                    onChange={(e) => setEditPriority(e.target.value as CrmLead['priority'])}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 font-bold"
                  >
                    <option value="low">Низкий</option>
                    <option value="normal">Обычный</option>
                    <option value="high">Высокий</option>
                    <option value="urgent">Срочно</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-500 block mb-1">Сумма сделки</label>
                  <input
                    type="text"
                    value={editDealAmount}
                    onChange={(e) => setEditDealAmount(e.target.value)}
                    placeholder="напр. 4 200 000 ₽"
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300"
                  />
                </div>
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-500 block mb-1">Комментарий / ТЗ заявки</label>
                <textarea
                  rows={3}
                  value={editComment}
                  onChange={(e) => setEditComment(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                />
              </div>
              <div className="flex justify-between items-center">
                <button
                  type="button"
                  onClick={() => handleDeleteLead(selectedLead.id)}
                  className="text-rose-600 hover:underline font-bold cursor-pointer"
                >
                  Удалить заявку
                </button>
                <button
                  type="button"
                  disabled={savingLead}
                  onClick={handleSaveDetails}
                  className="bg-[#0b3d66] hover:bg-navy-dark text-white px-4 py-2 rounded-xl font-bold cursor-pointer"
                >
                  {savingLead ? 'Сохранение...' : 'Сохранить изменения'}
                </button>
              </div>
            </div>

            {/* Notes & Timeline */}
            <div className="space-y-3">
              <h3 className="text-xs font-extrabold text-[#072640] flex items-center gap-1.5">
                <MessageSquare className="w-4 h-4 text-[#0b3d66]" /> История и заметки менеджера
              </h3>
              <form onSubmit={handleAddNote} className="flex gap-2">
                <input
                  type="text"
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Добавить заметку (напр., КП отправлено, перезвонить в пт)..."
                  className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-[#0b3d66]"
                />
                <button
                  type="submit"
                  className="bg-[#e6a417] text-[#072640] px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer"
                >
                  Добавить
                </button>
              </form>

              <div className="space-y-2">
                {(selectedLead.notes || []).map((n) => (
                  <div key={n.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                    <div className="flex justify-between text-[10px] text-slate-400 mb-1">
                      <span className="font-bold text-slate-600">{n.author}</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {n.created_at.replace('T', ' ').slice(0, 16)}
                      </span>
                    </div>
                    <div className="text-slate-800">{n.text}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MANUAL ADD LEAD MODAL */}
      {isAddOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsAddOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-[#072640]">Новая заявка вручную</h3>
              <button type="button" onClick={() => setIsAddOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateManual} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Организация *"
                  value={newCompany}
                  onChange={(e) => setNewCompany(e.target.value)}
                  className="px-3 py-2 border border-slate-300 rounded-xl"
                />
                <input
                  placeholder="ИНН (опционально)"
                  value={newInn}
                  onChange={(e) => setNewInn(e.target.value)}
                  className="px-3 py-2 border border-slate-300 rounded-xl"
                />
                <input
                  required
                  placeholder="Контактное лицо *"
                  value={newContact}
                  onChange={(e) => setNewContact(e.target.value)}
                  className="px-3 py-2 border border-slate-300 rounded-xl"
                />
                <input
                  required
                  placeholder="Телефон *"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  className="px-3 py-2 border border-slate-300 rounded-xl"
                />
                <input
                  placeholder="Email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="px-3 py-2 border border-slate-300 rounded-xl"
                />
                <input
                  placeholder="Мощность, кВА"
                  value={newPower}
                  onChange={(e) => setNewPower(e.target.value)}
                  className="px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>
              <select
                value={newCategorySlug}
                onChange={(e) => setNewCategorySlug(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl"
              >
                {TRANSFORMER_CATEGORIES.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.title}
                  </option>
                ))}
              </select>
              <textarea
                rows={3}
                placeholder="Комментарий / детали запроса"
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold cursor-pointer"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#0b3d66] text-white font-bold cursor-pointer"
                >
                  Сохранить в БД
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
