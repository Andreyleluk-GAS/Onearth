import React, { useState } from 'react';
import { Phone, Mail, Menu, X, ChevronDown, ShieldCheck, Zap, ArrowRight, Sparkles } from 'lucide-react';
import { LanguageSwitcher } from './LanguageSwitcher';
import { SpaLink } from './SpaLink';
import { useLanguage } from '../i18n/LanguageContext';
import { trackMetrikaGoal } from '../services/yandexMetrika';

interface Props {
  currentPath: string;
  onNavigate: (path: string) => void;
  onOpenQuoteModal: (categorySlug?: string) => void;
}

const getLogoUrl = () => {
  if (typeof window !== 'undefined' && window.location.pathname.startsWith('/Onearth')) {
    return '/Onearth/images/logo.webp';
  }
  return '/images/logo.webp';
};

export const Header: React.FC<Props> = ({ currentPath, onNavigate, onOpenQuoteModal }) => {
  const { t, categories } = useLanguage();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isCatalogDropdownOpen, setIsCatalogDropdownOpen] = useState(false);

  const handleNav = (path: string) => {
    onNavigate(path);
    setIsMobileMenuOpen(false);
    setIsCatalogDropdownOpen(false);
  };

  const navItems = [
    { label: t.nav.home, path: '/' },
    { label: t.nav.catalog, path: '/katalog/', hasDropdown: true },
    { label: 'Онлайн-расчет', path: '/calculator-tr/', isHighlight: true },
    { label: t.nav.custom, path: '/po-tz/' },
    { label: t.nav.delivery, path: '/postavka/' },
    { label: t.nav.contacts, path: '/kontakty/' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-surface-border shadow-sm">
      {/* Top Utility Bar with Language Switcher at Top Right */}
      <div className="bg-[#0b3d66] text-white text-xs py-1.5 px-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-4 text-slate-200">
            <span className="flex items-center gap-1 text-[#e6a417] font-semibold text-[11px] sm:text-xs">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              {t.nav.fcaBadge}
            </span>
            <span className="hidden md:inline text-slate-400">|</span>
            <span className="hidden md:inline text-slate-300 text-[11px]">
              {t.nav.directSourcing}
            </span>
          </div>

          <div className="flex items-center gap-3 sm:gap-4 ml-auto">
            <a
              href="tel:+73432269889"
              onClick={() => trackMetrikaGoal('phone_click', { location: 'header' })}
              className="hidden xs:flex items-center gap-1.5 text-white hover:text-[#e6a417] font-bold transition-colors"
            >
              <Phone className="w-3.5 h-3.5 text-[#e6a417]" />
              +7 (343) 226-98-89
            </a>
            <a
              href="mailto:info@hubeienergy.ru"
              onClick={() => trackMetrikaGoal('email_click', { location: 'header' })}
              className="hidden sm:flex items-center gap-1.5 text-slate-200 hover:text-white transition-colors"
            >
              <Mail className="w-3.5 h-3.5 text-[#e6a417]" />
              info@hubeienergy.ru
            </a>

            {/* Top-Right Language Switcher */}
            <LanguageSwitcher variant="topbar" />
          </div>
        </div>
      </div>

      {/* Main Header Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <SpaLink
          to="/"
          onNavigate={handleNav}
          className="text-left flex items-center gap-3.5 group cursor-pointer"
        >
          <img
            src={getLogoUrl()}
            alt="Hubei Onearth Trading Company Limited"
            className="h-9 sm:h-11 md:h-13 w-auto object-contain transition-transform group-hover:scale-102"
          />
          <div className="hidden xl:flex flex-col border-l border-slate-200 pl-3">
            <span className="text-[11px] font-bold text-[#0b3d66] uppercase tracking-wider leading-tight">
              {t.nav.tagline}
            </span>
            <span className="text-[10px] text-slate-500 font-medium">
              FCA (Free Carrier) · Incoterms 2020
            </span>
          </div>
        </SpaLink>

        {/* Desktop Navigation */}
        <nav aria-label="Основная навигация" className="hidden lg:flex items-center gap-5">
          {navItems.map((item) => {
            const cleanItem = item.path.replace(/\/$/, '') || '/';
            const isActive =
              cleanItem === '/'
                ? currentPath === '/'
                : currentPath.startsWith(cleanItem);

            if (item.hasDropdown) {
              return (
                <div
                  key={item.path}
                  className="relative group"
                  onMouseEnter={() => setIsCatalogDropdownOpen(true)}
                  onMouseLeave={() => setIsCatalogDropdownOpen(false)}
                >
                  <SpaLink
                    to={item.path}
                    onNavigate={handleNav}
                    className={`inline-flex items-center gap-1 text-sm font-bold transition-colors py-1 ${
                      isActive ? 'text-[#0b3d66] border-b-2 border-[#0b3d66]' : 'text-slate-700 hover:text-[#0b3d66]'
                    }`}
                  >
                    {item.label}
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400 group-hover:rotate-180 transition-transform" />
                  </SpaLink>

                  {/* Mega-Dropdown Menu */}
                  {isCatalogDropdownOpen && (
                    <div className="absolute top-full left-0 w-[470px] max-h-[82vh] overflow-y-auto bg-white rounded-2xl shadow-2xl border border-surface-border p-3.5 pt-2.5 z-50 animate-fadeIn">
                      {/* Единая карточка перехода в Онлайн-расчет и САПР ЕСКД */}
                      <SpaLink
                        to="/calculator-tr/"
                        onNavigate={handleNav}
                        className="w-full mb-2.5 p-3 bg-gradient-to-r from-[#072640] via-[#0b3d66] to-[#072640] hover:from-[#0b3d66] hover:to-[#072640] rounded-xl text-white flex items-center justify-between gap-3 text-left shadow-md border border-[#e6a417]/35 group/cad cursor-pointer transition-all"
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-[#e6a417]/20 border border-[#e6a417]/35 flex items-center justify-center text-[#e6a417] shrink-0">
                            <Sparkles className="w-4 h-4 text-[#e6a417]" />
                          </div>
                          <div>
                            <div className="text-xs font-black text-white flex items-center gap-1.5">
                              <span>Онлайн-расчет и чертежи ЕСКД</span>
                              <span className="text-[9px] bg-[#e6a417] text-[#072640] font-black px-1.5 py-0.5 rounded uppercase">CAD / DXF</span>
                            </div>
                            <div className="text-[11px] text-slate-200">САПР-чертеж по ГОСТ 2.301 и расчет параметров</div>
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#e6a417] group-hover/cad:translate-x-1 transition-transform shrink-0" />
                      </SpaLink>

                      <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-2.5 py-1.5 border-b border-slate-100 mb-1">
                        {t.nav.catalogDropdownHeader}
                      </div>
                      <div className="space-y-0.5">
                        {categories.map((cat) => (
                          <SpaLink
                            key={cat.slug}
                            to={`/katalog/${cat.slug}/`}
                            onNavigate={handleNav}
                            className="w-full text-left px-3 py-1.5 rounded-lg hover:bg-slate-50 text-xs font-semibold text-slate-800 hover:text-[#0b3d66] transition-colors flex items-center justify-between group/item"
                          >
                            <span className="truncate text-slate-700 group-hover/item:text-[#0b3d66]">
                              {cat.shortTitle}
                            </span>
                            <span className="text-[10px] bg-slate-100 text-slate-600 group-hover/item:bg-blue-50 group-hover/item:text-[#0b3d66] px-2 py-0.5 rounded font-mono font-bold shrink-0 whitespace-nowrap ml-3">
                              {cat.voltageClass}&nbsp;kV
                            </span>
                          </SpaLink>
                        ))}
                      </div>
                      <div className="mt-2.5 pt-2 border-t border-slate-100">
                        <SpaLink
                          to="/katalog/"
                          onNavigate={handleNav}
                          className="block w-full text-center text-xs font-bold text-[#0b3d66] hover:underline py-1"
                        >
                          {t.nav.viewAllCatalog}
                        </SpaLink>
                      </div>
                    </div>
                  )}
                </div>
              );
            }

            if (item.isHighlight) {
              return (
                <SpaLink
                  key={item.path}
                  to={item.path}
                  onNavigate={handleNav}
                  className={`inline-flex items-center gap-1.5 text-sm font-bold px-2.5 py-1 rounded-lg transition-all ${
                    isActive
                      ? 'bg-[#0b3d66] text-white shadow-sm'
                      : 'bg-amber-50 text-[#0b3d66] border border-[#e6a417]/50 hover:bg-[#0b3d66] hover:text-white'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#e6a417]" />
                  <span>{item.label}</span>
                  <span className="text-[9px] bg-[#e6a417] text-[#072640] font-black px-1 py-0.5 rounded uppercase leading-none">
                    CAD
                  </span>
                </SpaLink>
              );
            }

            return (
              <SpaLink
                key={item.path}
                to={item.path}
                onNavigate={handleNav}
                className={`text-sm font-bold transition-colors py-1 ${
                  isActive
                    ? 'text-[#0b3d66] border-b-2 border-[#0b3d66]'
                    : 'text-slate-700 hover:text-[#0b3d66]'
                }`}
              >
                {item.label}
              </SpaLink>
            );
          })}
        </nav>

        {/* CTA Button */}
        <div className="hidden sm:flex items-center gap-3">
          <button
            type="button"
            onClick={() => onOpenQuoteModal()}
            className="inline-flex items-center gap-2 bg-[#e6a417] hover:bg-[#d2930f] text-[#072640] px-4 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider shadow-md hover:shadow-lg transition-all active:scale-95"
          >
            <Zap className="w-3.5 h-3.5" />
            {t.nav.rfq}
          </button>
        </div>

        {/* Mobile Hamburger Button */}
        <button
          type="button"
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="lg:hidden p-2 text-slate-700 hover:text-navy hover:bg-slate-100 rounded-lg transition-colors"
        >
          {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Drawer Menu */}
      {isMobileMenuOpen && (
        <div className="lg:hidden border-t border-surface-border bg-white px-4 py-4 space-y-3 shadow-xl">
          {/* Mobile Language Switcher */}
          <div>
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
              Язык сайта / Language
            </div>
            <LanguageSwitcher variant="mobile" />
          </div>

          <div className="space-y-1 pt-1">
            {navItems.map((item) => (
              <div key={item.path}>
                <SpaLink
                  to={item.path}
                  onNavigate={handleNav}
                  className={`block w-full text-left py-2 px-3 rounded-lg text-sm font-bold ${
                    item.isHighlight
                      ? 'bg-gradient-to-r from-[#072640] to-[#0b3d66] text-white border border-[#e6a417]/35 flex items-center justify-between'
                      : 'text-slate-800 hover:bg-slate-50 hover:text-navy'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.isHighlight && <span className="text-[10px] bg-[#e6a417] text-[#072640] font-black px-1.5 py-0.5 rounded">CAD / DXF</span>}
                </SpaLink>
                {item.hasDropdown && (
                  <div className="pl-4 py-1 space-y-1">
                    {categories.map((cat) => (
                      <SpaLink
                        key={cat.slug}
                        to={`/katalog/${cat.slug}/`}
                        onNavigate={handleNav}
                        className="block w-full text-left py-1.5 px-3 rounded-md text-xs text-slate-600 hover:text-navy hover:bg-slate-50"
                      >
                        • {cat.shortTitle}
                      </SpaLink>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => {
                setIsMobileMenuOpen(false);
                onOpenQuoteModal();
              }}
              className="w-full bg-[#e6a417] text-[#072640] py-2.5 rounded-lg font-bold text-xs uppercase text-center"
            >
              {t.nav.rfq}
            </button>
            <a
              href="tel:+73432269889"
              onClick={() => trackMetrikaGoal('phone_click', { location: 'header_mobile' })}
              className="w-full bg-slate-100 text-navy py-2 rounded-lg font-semibold text-xs text-center flex items-center justify-center gap-1.5"
            >
              <Phone className="w-3.5 h-3.5 text-[#e6a417]" />
              {t.nav.callUs}: +7 (343) 226-98-89
            </a>
          </div>
        </div>
      )}
    </header>
  );
};

