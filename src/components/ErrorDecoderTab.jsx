import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  AlertTriangle,
  Bot,
  Check,
  Clock,
  Copy,
  Loader2,
  PhoneCall,
  Search,
  Send,
  Sparkles,
  Wrench,
  Zap,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { askErrorAssistant, isLiveBackendConfigured } from '../services/api';

const PORTAL_FILTERS = [
  { key: 'all', label: { en: 'All Portals', ne: 'सबै पोर्टल', new: 'फुक्क पोर्टल' } },
  { key: 'dop', label: { en: 'e-Passport (DoP)', ne: 'ई-राहदानी', new: 'ई-राहदानी' } },
  { key: 'dotm', label: { en: 'Driving License (DoTM)', ne: 'यातायात लाइसेन्स', new: 'यातायात लाइसेन्स' } },
  { key: 'nagarik', label: { en: 'Nagarik App', ne: 'नागरिक एप', new: 'नागरिक एप' } },
  { key: 'ird', label: { en: 'IRD / PAN', ne: 'राजस्व / PAN', new: 'राजस्व / PAN' } },
];

export default function ErrorDecoderTab({ errorCodes, loading, onGuideExplain }) {
  const { lang, bi, t, num } = useLanguage();
  const [search, setSearch] = useState('');
  const [portalFilter, setPortalFilter] = useState('all');
  const [copiedCode, setCopiedCode] = useState(null);

  // Ask AI (RAG-ready) state
  const [aiQuery, setAiQuery] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResponse, setAiResponse] = useState(null);

  const liveBackend = isLiveBackendConfigured();

  const filteredErrors = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (errorCodes || []).filter((item) => {
      if (portalFilter !== 'all' && item.portalKey !== portalFilter) return false;
      if (!q) return true;
      const haystack = [
        item.code,
        item.portal,
        item.title?.en,
        item.title?.ne,
        item.title?.new,
        item.meaning?.en,
        item.meaning?.ne,
        item.meaning?.new,
        ...(item.keywords || []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [errorCodes, search, portalFilter]);

  const handleCopy = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(null), 1600);
    } catch {
      // clipboard fallback silently ignored
    }
  };

  const handleOneTapSample = (code) => {
    setPortalFilter('all');
    setSearch(code);
    const matched = (errorCodes || []).find((e) => e.code === code);
    if (matched && onGuideExplain) {
      onGuideExplain(
        `${matched.code}: ${bi(matched.title)} — ${bi(matched.meaning)}`,
        matched.code
      );
    }
  };

  const handleAskAi = async (promptOverride) => {
    const text = (promptOverride ?? aiQuery).trim();
    if (!text) return;
    if (promptOverride) setAiQuery(promptOverride);

    setAiLoading(true);
    try {
      const res = await askErrorAssistant(text, lang);
      setAiResponse(res);
      if (res && onGuideExplain) {
        onGuideExplain(res.spokenSummary || res.answer, res.matchedCode || 'AI');
      }
    } finally {
      setAiLoading(false);
    }
  };

  const getSeverityBadge = (severity) => {
    if (severity === 'high') {
      return {
        cls: 'bg-nepal-crimsonSoft text-nepal-crimson border-nepal-crimson/20',
        icon: AlertCircle,
        label: t('errors.severityHigh'),
      };
    }
    if (severity === 'medium') {
      return {
        cls: 'bg-nepal-goldSoft text-amber-900 border-amber-200',
        icon: AlertTriangle,
        label: t('errors.severityMedium'),
      };
    }
    return {
      cls: 'bg-nepal-blueSoft text-nepal-blue border-nepal-blue/20',
      icon: Clock,
      label: t('errors.severityLow'),
    };
  };

  const quickPrompts = t('errors.quickPrompts') || [];
  const oneTapSamples = t('errors.oneTapSamples') || [];

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className="space-y-6"
    >
      {/* Header */}
      <div>
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-nepal-blue">
          {t('errors.heading')}
        </h2>
        <p className="mt-1 text-sm text-slate-600 max-w-2xl">{t('errors.subheading')}</p>
      </div>

      {/* Ask AI — RAG-Ready Card */}
      <div className="rounded-3xl border border-nepal-blue/20 bg-gradient-to-br from-nepal-blueSoft/85 via-white/95 to-nepal-crimsonSoft/45 p-5 sm:p-6 shadow-civic">
        <div className="flex flex-wrap items-start justify-between gap-2 mb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-nepal-blue to-nepal-blueDark text-white shadow-sm">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-nepal-blue flex items-center gap-1.5">
                {t('errors.askAiTitle')}
                <Sparkles className="h-4 w-4 text-nepal-crimson" />
              </h3>
              <p className="text-xs text-slate-600">{t('errors.askAiSubtitle')}</p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-ivory-300 bg-white px-3 py-1 font-mono text-[11px] font-semibold text-slate-600">
            <span
              className={`h-2 w-2 rounded-full ${liveBackend ? 'bg-nepal-emerald' : 'bg-nepal-gold'}`}
            />
            {liveBackend ? t('status.liveApi') : t('errors.endpointHint')}
          </span>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAskAi();
          }}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <input
            type="text"
            value={aiQuery}
            onChange={(e) => setAiQuery(e.target.value)}
            placeholder={t('errors.askAiPlaceholder')}
            className="flex-1 rounded-xl border border-ivory-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-nepal-blue focus:outline-none focus:ring-4 focus:ring-nepal-blue/10"
          />
          <button
            type="submit"
            disabled={aiLoading || !aiQuery.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-nepal-blue to-nepal-blueDark px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:shadow-glowNavy disabled:opacity-50 disabled:cursor-not-allowed transition-all shrink-0"
          >
            {aiLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {t('errors.thinking')}
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                {t('errors.askButton')}
              </>
            )}
          </button>
        </form>

        {/* Quick Prompt Chips */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-bold text-slate-500 mr-1">
            {t('errors.quickPromptsLabel')}
          </span>
          {Array.isArray(quickPrompts) &&
            quickPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => handleAskAi(prompt)}
                className="rounded-full border border-ivory-300 bg-white/95 px-3 py-1 text-xs font-semibold text-slate-700 hover:border-nepal-blue/40 hover:bg-nepal-blueSoft hover:text-nepal-blue transition-colors"
              >
                {prompt}
              </button>
            ))}
        </div>

        {/* AI Response Panel */}
        {aiResponse && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-4 rounded-2xl border border-nepal-blue/20 bg-white p-4 shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-nepal-blue">
                <Sparkles className="h-3.5 w-3.5 text-nepal-crimson" />
                {t('errors.sourceLabel')}: {aiResponse.source}
              </span>
              {aiResponse.matchedCode && (
                <span className="rounded-md bg-nepal-crimsonSoft px-2 py-0.5 font-mono text-xs font-bold text-nepal-crimson">
                  {aiResponse.matchedCode}
                </span>
              )}
            </div>
            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
              {aiResponse.answer}
            </p>
          </motion.div>
        )}
      </div>

      {/* One-Tap Sample Error Chips for Instant Judge Demo */}
      <div className="rounded-2xl border border-ivory-300 bg-white/90 p-3.5 shadow-sm flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-nepal-crimson mr-1">
          <Zap className="h-3.5 w-3.5 text-nepal-gold" />
          {t('errors.oneTapLabel')}
        </span>
        {Array.isArray(oneTapSamples) &&
          oneTapSamples.map((sample) => {
            const active = search.trim().toUpperCase() === sample.code;
            return (
              <button
                key={sample.code}
                type="button"
                onClick={() => handleOneTapSample(sample.code)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                  active
                    ? 'bg-nepal-crimson text-white shadow-sm'
                    : 'border border-nepal-crimson/20 bg-nepal-crimsonSoft/70 text-nepal-crimson hover:bg-nepal-crimson hover:text-white'
                }`}
              >
                {sample.label}
              </button>
            );
          })}
        {search && (
          <button
            type="button"
            onClick={() => setSearch('')}
            className="ml-auto text-xs font-bold text-slate-500 hover:text-nepal-blue"
          >
            {t('drawer.clearAll')}
          </button>
        )}
      </div>

      {/* Search & Portal Filters */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1 max-w-xl">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('errors.searchPlaceholder')}
            className="w-full rounded-xl border border-ivory-300 bg-white pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 shadow-sm focus:border-nepal-blue focus:outline-none focus:ring-4 focus:ring-nepal-blue/10"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {PORTAL_FILTERS.map((pf) => {
            const active = portalFilter === pf.key;
            return (
              <button
                key={pf.key}
                type="button"
                onClick={() => setPortalFilter(pf.key)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-colors ${
                  active
                    ? 'bg-nepal-blue text-white shadow-sm'
                    : 'border border-ivory-300 bg-white text-slate-600 hover:bg-ivory-100 hover:text-nepal-blue'
                }`}
              >
                {bi(pf.label)}
              </button>
            );
          })}
        </div>
      </div>

      {/* Error Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 animate-pulse">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-56 rounded-2xl bg-ivory-200" />
          ))}
        </div>
      ) : filteredErrors.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-ivory-300 bg-white p-10 text-center">
          <AlertCircle className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-2 text-sm font-semibold text-slate-600">{t('errors.noResults')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredErrors.map((err) => {
            const sev = getSeverityBadge(err.severity);
            const SevIcon = sev.icon;
            const isCopied = copiedCode === err.code;

            return (
              <motion.article
                key={err.code}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-col justify-between rounded-2xl border border-ivory-300 bg-white/95 p-5 shadow-civic hover:border-nepal-blue/40 transition-colors"
              >
                <div>
                  {/* Card Top Row */}
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2">
                      <span className="rounded-lg bg-nepal-blue px-2.5 py-1 font-mono text-xs font-bold text-white">
                        {err.code}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(err.code)}
                        className="inline-flex items-center gap-1 rounded-lg border border-ivory-300 px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-ivory-100"
                      >
                        {isCopied ? (
                          <>
                            <Check className="h-3 w-3 text-nepal-emerald" />
                            {t('errors.copied')}
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            {t('errors.copyCode')}
                          </>
                        )}
                      </button>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${sev.cls}`}
                    >
                      <SevIcon className="h-3 w-3" />
                      {sev.label}
                    </span>
                  </div>

                  <p className="text-xs font-extrabold uppercase tracking-wide text-nepal-crimson">
                    {err.portal}
                  </p>
                  <h3 className="mt-1 text-base font-extrabold text-slate-900 leading-snug">
                    {bi(err.title)}
                  </h3>

                  {/* Plain-language meaning */}
                  <div className="mt-3 rounded-xl bg-ivory-100 border border-ivory-200 p-3">
                    <p className="text-[11px] font-extrabold uppercase tracking-wide text-slate-500 mb-1">
                      {t('errors.whatItMeans')}
                    </p>
                    <p className="text-sm leading-relaxed text-slate-700">{bi(err.meaning)}</p>
                  </div>

                  {/* Step-by-step fixes */}
                  <div className="mt-3.5">
                    <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-nepal-blue mb-2">
                      <Wrench className="h-3.5 w-3.5 text-nepal-crimson" />
                      {t('errors.howToFix')}
                    </p>
                    <ol className="space-y-1.5">
                      {(err.fixes || []).map((fix, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-700"
                        >
                          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-nepal-blueSoft text-[11px] font-extrabold text-nepal-blue">
                            {num(idx + 1)}
                          </span>
                          <span>{bi(fix)}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>

                {/* Helpline footer */}
                <div className="mt-4 pt-3 border-t border-ivory-200 flex items-center gap-2 text-xs font-semibold text-slate-600">
                  <PhoneCall className="h-3.5 w-3.5 text-nepal-emerald shrink-0" />
                  <span className="truncate">{bi(err.helpline)}</span>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}
    </motion.section>
  );
}
