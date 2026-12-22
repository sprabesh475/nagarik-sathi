import React from 'react';
import {
  AlertTriangle,
  Download,
  GitBranch,
  Landmark,
  Sparkles,
  WifiOff,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

const LANG_BUTTONS = [
  { code: 'en', label: 'EN' },
  { code: 'ne', label: 'नेपाली' },
  { code: 'new', label: 'नेपाल भाषा' },
];

export default function Navbar({
  activeTab,
  onSelectTab,
  isOnline,
  canInstall,
  onInstall,
  showWelcome,
  onToggleWelcome,
  guideVisible,
  onToggleGuide,
  onQuickLangChange,
}) {
  const { lang, t } = useLanguage();

  const tabs = [
    { id: 'services', label: t('nav.services'), icon: GitBranch },
    { id: 'errors', label: t('nav.errors'), icon: AlertTriangle },
    { id: 'budget', label: t('nav.budget'), icon: Landmark },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-ivory-300/80 bg-ivory-50/90 backdrop-blur-xl">
      {/* Vibrant Nepal Crimson → Marigold Gold → Himalayan Navy Civic Ribbon */}
      <div className="h-1 w-full bg-gradient-to-r from-nepal-crimson via-nepal-gold to-nepal-blue" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-2 sm:gap-3">
          {/* Brand Logo */}
          <button
            type="button"
            onClick={onToggleWelcome}
            title={t('welcome.title')}
            className="flex items-center gap-2.5 min-w-0 text-left group"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-nepal-blue via-nepal-blueDark to-nepal-blue text-white shadow-sm ring-2 ring-nepal-crimson/25 group-hover:scale-105 transition-transform">
              <svg viewBox="0 0 32 32" className="h-6 w-6" aria-hidden="true">
                <path
                  d="M7 4 L25 13.5 L14.5 13.5 L25 27 L7 27 Z"
                  fill="#C8102E"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                <circle cx="12.2" cy="21.5" r="2.2" fill="#FFFFFF" />
                <circle cx="12.2" cy="11.5" r="1.4" fill="#FFFFFF" />
              </svg>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="truncate text-base sm:text-lg font-extrabold tracking-tight text-nepal-blue">
                  {t('brandName')}
                </h1>
              </div>
              <p className="hidden lg:block truncate text-[11px] font-medium text-slate-500">
                {t('brandTagline')}
              </p>
            </div>
          </button>

          {/* Desktop Center Navigation Tabs */}
          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-1 rounded-2xl bg-ivory-200/80 p-1 border border-ivory-300/80"
          >
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id && !showWelcome;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectTab(tab.id)}
                  className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-bold transition-all ${
                    isActive
                      ? 'bg-white text-nepal-blue shadow-sm ring-1 ring-ivory-300'
                      : 'text-slate-600 hover:text-nepal-blue hover:bg-white/60'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 ${isActive ? 'text-nepal-crimson' : 'text-slate-500'}`}
                  />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Controls: Offline Badge, Show 3D Guide, Install, 3-Way Language Switcher */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {!isOnline && (
              <span
                role="status"
                className="hidden xl:inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900"
              >
                <WifiOff className="h-3.5 w-3.5 text-amber-600" />
                {t('status.offlineBadge')}
              </span>
            )}

            {!showWelcome && !guideVisible && (
              <button
                type="button"
                onClick={onToggleGuide}
                className="inline-flex items-center gap-1 rounded-xl border border-nepal-gold/40 bg-nepal-goldSoft px-2.5 py-1.5 text-xs font-bold text-amber-900 hover:bg-nepal-gold hover:text-white transition-colors"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t('guide.showGuide')}</span>
              </button>
            )}

            {canInstall && (
              <button
                type="button"
                onClick={onInstall}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-nepal-blue/25 bg-nepal-blueSoft px-3 py-1.5 text-xs font-bold text-nepal-blue hover:bg-nepal-blue hover:text-white transition-colors"
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden xl:inline">{t('status.installApp')}</span>
              </button>
            )}

            {/* Sleek 3-Way Trilingual Switcher: EN | नेपाली | नेपाल भाषा */}
            <div
              role="group"
              aria-label="Language switcher"
              className="inline-flex items-center rounded-xl border border-ivory-300 bg-white/95 p-0.5 shadow-sm"
            >
              {LANG_BUTTONS.map((btn) => {
                const active = lang === btn.code;
                const activeBg =
                  btn.code === 'en'
                    ? 'bg-nepal-blue text-white shadow-sm'
                    : btn.code === 'ne'
                      ? 'bg-nepal-crimson text-white shadow-sm'
                      : 'bg-nepal-gold text-white shadow-sm';

                return (
                  <button
                    key={btn.code}
                    type="button"
                    onClick={() => onQuickLangChange(btn.code)}
                    aria-pressed={active}
                    className={`rounded-lg px-2 sm:px-2.5 py-1.5 text-[11px] sm:text-xs font-bold whitespace-nowrap transition-all ${
                      active ? activeBg : 'text-slate-600 hover:text-slate-900 hover:bg-ivory-100'
                    }`}
                  >
                    {btn.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Mobile Tab Strip */}
        <nav
          aria-label="Mobile Navigation"
          className="flex md:hidden items-center gap-1.5 pb-2.5 overflow-x-auto"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id && !showWelcome;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-bold transition-all ${
                  isActive
                    ? 'bg-nepal-blue text-white shadow-sm'
                    : 'bg-ivory-200/80 text-slate-700 hover:bg-ivory-300/70'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Subtle Responsive Offline Banner */}
      {!isOnline && (
        <div
          role="status"
          className="xl:hidden border-t border-amber-200 bg-amber-50 px-4 py-1.5 text-center text-xs font-semibold text-amber-900 flex items-center justify-center gap-1.5"
        >
          <WifiOff className="h-3.5 w-3.5 text-amber-600 shrink-0" />
          <span>{t('status.offlineBadge')}</span>
        </div>
      )}
    </header>
  );
}
