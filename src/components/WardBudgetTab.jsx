import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  Filter,
  Landmark,
  Loader2,
  PieChart,
  Search,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { formatCompactNpr, useLanguage } from '../context/LanguageContext';
import { askBudgetAssistant, isLiveBackendConfigured } from '../services/api';

const FALLBACK_COLORS = ['#0F2B5B', '#0284C7', '#D97706', '#059669', '#C8102E'];

function BudgetDonutBreakdown({ categories, items, totalAllocated, utilizationPct }) {
  const { lang, bi, t, num } = useLanguage();

  const segments = useMemo(() => {
    const map = new Map();
    categories.forEach((cat, idx) => {
      map.set(cat.id, {
        id: cat.id,
        label: cat.label,
        color: cat.color || FALLBACK_COLORS[idx % FALLBACK_COLORS.length],
        allocated: 0,
        spent: 0,
      });
    });

    items.forEach((item) => {
      const entry = map.get(item.categoryId);
      if (entry) {
        entry.allocated += item.allocatedNpr;
        entry.spent += item.spentNpr;
      }
    });

    return Array.from(map.values())
      .filter((s) => s.allocated > 0)
      .sort((a, b) => b.allocated - a.allocated);
  }, [categories, items]);

  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  let runningOffset = 0;

  return (
    <div className="rounded-3xl border border-ivory-300 bg-white/95 p-5 shadow-civic">
      <div className="flex items-center gap-2 mb-4">
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-nepal-blueSoft text-nepal-blue">
          <PieChart className="h-4 w-4" />
        </div>
        <div>
          <h3 className="text-sm sm:text-base font-extrabold text-nepal-blue">
            {t('budget.chartTitle')}
          </h3>
          <p className="text-xs text-slate-500">{t('budget.chartSubtitle')}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        {/* Crisp SVG Donut Chart */}
        <div className="md:col-span-4 flex justify-center">
          <div className="relative h-40 w-40">
            <svg viewBox="0 0 150 150" className="h-full w-full -rotate-90">
              <circle
                cx="75"
                cy="75"
                r={radius}
                fill="none"
                stroke="#F3EEE7"
                strokeWidth="18"
              />
              {segments.map((seg) => {
                const share = totalAllocated ? seg.allocated / totalAllocated : 0;
                const dashLen = Math.max(share * circumference - 2, 0);
                const offset = runningOffset;
                runningOffset += share * circumference;

                return (
                  <circle
                    key={seg.id}
                    cx="75"
                    cy="75"
                    r={radius}
                    fill="none"
                    stroke={seg.color}
                    strokeWidth="18"
                    strokeDasharray={`${dashLen} ${circumference}`}
                    strokeDashoffset={-offset}
                    strokeLinecap="butt"
                    className="transition-all duration-500"
                  />
                );
              })}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-2xl font-extrabold text-nepal-blue">
                {num(utilizationPct)}%
              </span>
              <span className="text-[11px] font-bold text-slate-500">
                {t('budget.donutLabel')}
              </span>
            </div>
          </div>
        </div>

        {/* Category Bars */}
        <div className="md:col-span-8 space-y-3">
          {segments.map((seg) => {
            const sharePct = totalAllocated
              ? Math.round((seg.allocated / totalAllocated) * 100)
              : 0;
            const spentRatio = seg.allocated
              ? Math.round((seg.spent / seg.allocated) * 100)
              : 0;

            return (
              <div key={seg.id} className="space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 font-bold text-slate-800">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: seg.color }}
                    />
                    <span>{bi(seg.label)}</span>
                    <span className="text-[11px] font-semibold text-slate-400">
                      ({num(sharePct)}%)
                    </span>
                  </div>
                  <div className="font-bold text-slate-700">
                    <span className="text-nepal-emerald">
                      {formatCompactNpr(seg.spent, lang)}
                    </span>
                    <span className="text-slate-400 mx-1">/</span>
                    <span className="text-nepal-blue">
                      {formatCompactNpr(seg.allocated, lang)}
                    </span>
                  </div>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-ivory-200">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.min(spentRatio, 100)}%`,
                      backgroundColor: seg.color,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function WardBudgetTab({ budgetData, loading, onGuideAnswer }) {
  const { lang, bi, t, num } = useLanguage();
  const [selectedWard, setSelectedWard] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('all');

  // Budget Q&A (RAG-ready)
  const [qaQuery, setQaQuery] = useState('');
  const [qaLoading, setQaLoading] = useState(false);
  const [qaResult, setQaResult] = useState(null);

  const liveBackend = isLiveBackendConfigured();

  const filteredItems = useMemo(() => {
    const items = budgetData?.items || [];
    return items.filter((item) => {
      if (selectedWard !== 'all' && item.wardId !== selectedWard) return false;
      if (selectedCategory !== 'all' && item.categoryId !== selectedCategory) return false;
      return true;
    });
  }, [budgetData, selectedWard, selectedCategory]);

  const summary = useMemo(() => {
    const allocated = filteredItems.reduce((sum, i) => sum + i.allocatedNpr, 0);
    const spent = filteredItems.reduce((sum, i) => sum + i.spentNpr, 0);
    const pct = allocated ? Math.round((spent / allocated) * 100) : 0;
    return { allocated, spent, pct, count: filteredItems.length };
  }, [filteredItems]);

  const handleAskBudget = async (promptOverride) => {
    const text = (promptOverride ?? qaQuery).trim();
    if (!text) return;
    if (promptOverride) setQaQuery(promptOverride);

    setQaLoading(true);
    try {
      const res = await askBudgetAssistant(text, lang, {
        wardId: selectedWard,
        categoryId: selectedCategory,
      });
      setQaResult(res);
      if (res && onGuideAnswer) {
        onGuideAnswer(res.spokenSummary || res.answer);
      }
    } finally {
      setQaLoading(false);
    }
  };

  const getStatusPill = (status) => {
    if (status === 'completed') {
      return {
        cls: 'bg-nepal-emeraldSoft text-nepal-emerald border-emerald-200',
        icon: CheckCircle2,
        label: t('budget.statusCompleted'),
      };
    }
    if (status === 'tender_open') {
      return {
        cls: 'bg-nepal-goldSoft text-amber-900 border-amber-200',
        icon: FileSpreadsheet,
        label: t('budget.statusTender'),
      };
    }
    return {
      cls: 'bg-nepal-blueSoft text-nepal-blue border-nepal-blue/20',
      icon: Clock,
      label: t('budget.statusInProgress'),
    };
  };

  if (loading || !budgetData) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-36 rounded-3xl bg-ivory-200" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 rounded-2xl bg-ivory-200" />
          ))}
        </div>
      </div>
    );
  }

  const quickPrompts = t('budget.qaQuickPrompts') || [];

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className="space-y-6"
    >
      {/* Header + Fiscal Year Badge */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-nepal-blue">
            {t('budget.heading')}
          </h2>
          <p className="mt-1 text-sm text-slate-600 max-w-2xl">{t('budget.subheading')}</p>
        </div>

        <div className="self-start sm:self-auto inline-flex items-center gap-2 rounded-xl border border-nepal-crimson/20 bg-nepal-crimsonSoft px-3.5 py-2 text-xs font-extrabold text-nepal-crimson">
          <Calendar className="h-4 w-4" />
          <span>{bi(budgetData.fiscalYear)}</span>
        </div>
      </div>

      {/* Budget Q&A RAG Search Bar */}
      <div className="rounded-3xl border border-nepal-crimson/20 bg-gradient-to-br from-white via-nepal-goldSoft/40 to-nepal-blueSoft/60 p-5 sm:p-6 shadow-civic">
        <div className="flex flex-wrap items-start justify-between gap-2 mb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-nepal-crimson to-nepal-crimsonDark text-white shadow-sm">
              <Landmark className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-nepal-blue">{t('budget.qaTitle')}</h3>
              <p className="text-xs text-slate-600">{t('budget.qaSubtitle')}</p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-ivory-300 bg-white px-3 py-1 font-mono text-[11px] font-semibold text-slate-600">
            <span
              className={`h-2 w-2 rounded-full ${liveBackend ? 'bg-nepal-emerald' : 'bg-nepal-gold'}`}
            />
            {liveBackend ? t('status.liveApi') : t('budget.endpointHint')}
          </span>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAskBudget();
          }}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={qaQuery}
              onChange={(e) => setQaQuery(e.target.value)}
              placeholder={t('budget.qaPlaceholder')}
              className="w-full rounded-xl border border-ivory-300 bg-white pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-nepal-blue focus:outline-none focus:ring-4 focus:ring-nepal-blue/10"
            />
          </div>
          <button
            type="submit"
            disabled={qaLoading || !qaQuery.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-nepal-crimson to-nepal-crimsonDark px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:shadow-glowCrimson disabled:opacity-50 disabled:cursor-not-allowed transition-all shrink-0"
          >
            {qaLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {t('budget.qaButton')}
          </button>
        </form>

        {/* 3 One-Tap Demo Questions */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-bold text-slate-500 mr-1">
            {t('budget.qaQuickLabel')}
          </span>
          {Array.isArray(quickPrompts) &&
            quickPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => handleAskBudget(prompt)}
                className="rounded-full border border-nepal-crimson/20 bg-white px-3 py-1 text-xs font-semibold text-slate-700 hover:border-nepal-crimson hover:bg-nepal-crimsonSoft hover:text-nepal-crimson transition-colors"
              >
                {prompt}
              </button>
            ))}
        </div>

        {/* Budget Q&A Answer */}
        {qaResult && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-4 rounded-2xl border border-nepal-crimson/20 bg-white p-4 shadow-sm"
          >
            <p className="text-xs font-extrabold text-nepal-blue mb-1.5">{qaResult.source}</p>
            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
              {qaResult.answer}
            </p>
          </motion.div>
        )}
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between rounded-2xl border border-ivory-300 bg-white/95 p-3.5 shadow-sm">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-slate-600">
          <Filter className="h-4 w-4 text-nepal-blue" />
          <span>{bi(budgetData.municipality)}</span>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <select
            aria-label={t('budget.filterWard')}
            value={selectedWard}
            onChange={(e) => setSelectedWard(e.target.value)}
            className="rounded-xl border border-ivory-300 bg-ivory-50 px-3.5 py-2 text-sm font-bold text-slate-800 focus:border-nepal-blue focus:bg-white focus:outline-none"
          >
            <option value="all">{t('budget.allWards')}</option>
            {(budgetData.wards || []).map((w) => (
              <option key={w.id} value={w.id}>
                {bi(w.label)}
              </option>
            ))}
          </select>

          <select
            aria-label={t('budget.filterCategory')}
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="rounded-xl border border-ivory-300 bg-ivory-50 px-3.5 py-2 text-sm font-bold text-slate-800 focus:border-nepal-blue focus:bg-white focus:outline-none"
          >
            <option value="all">{t('budget.allCategories')}</option>
            {(budgetData.categories || []).map((c) => (
              <option key={c.id} value={c.id}>
                {bi(c.label)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl border border-ivory-300 bg-white/95 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>{t('budget.totalAllocated')}</span>
            <Wallet className="h-4 w-4 text-nepal-blue" />
          </div>
          <p className="mt-2 text-lg sm:text-xl font-extrabold text-nepal-blue">
            {formatCompactNpr(summary.allocated, lang)}
          </p>
        </div>

        <div className="rounded-2xl border border-ivory-300 bg-white/95 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>{t('budget.totalSpent')}</span>
            <TrendingUp className="h-4 w-4 text-nepal-emerald" />
          </div>
          <p className="mt-2 text-lg sm:text-xl font-extrabold text-nepal-emerald">
            {formatCompactNpr(summary.spent, lang)}
          </p>
        </div>

        <div className="rounded-2xl border border-ivory-300 bg-white/95 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>{t('budget.utilization')}</span>
            <CheckCircle2 className="h-4 w-4 text-nepal-crimson" />
          </div>
          <p className="mt-2 text-lg sm:text-xl font-extrabold text-nepal-crimson">
            {num(summary.pct)}%
          </p>
        </div>

        <div className="rounded-2xl border border-ivory-300 bg-white/95 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>{t('budget.activeProjects')}</span>
            <Building2 className="h-4 w-4 text-nepal-gold" />
          </div>
          <p className="mt-2 text-lg sm:text-xl font-extrabold text-slate-900">
            {num(summary.count)}
          </p>
        </div>
      </div>

      {/* Visual Spending Breakdown Donut + Category Bar Chart */}
      {filteredItems.length > 0 && (
        <BudgetDonutBreakdown
          categories={budgetData.categories || []}
          items={filteredItems}
          totalAllocated={summary.allocated}
          utilizationPct={summary.pct}
        />
      )}

      {/* Ward Budget Cards */}
      {filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-ivory-300 bg-white p-10 text-center">
          <p className="text-sm font-semibold text-slate-600">{t('budget.noProjects')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredItems.map((item) => {
            const pct = item.allocatedNpr
              ? Math.round((item.spentNpr / item.allocatedNpr) * 100)
              : 0;
            const status = getStatusPill(item.status);
            const StatusIcon = status.icon;

            return (
              <motion.article
                key={item.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-col justify-between rounded-2xl border border-ivory-300 bg-white/95 p-5 shadow-civic hover:border-nepal-blue/40 transition-colors"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md bg-nepal-blueSoft px-2 py-0.5 text-[11px] font-extrabold text-nepal-blue">
                        {bi(item.wardName)}
                      </span>
                      <span className="rounded-md bg-ivory-200 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                        {bi(item.categoryName)}
                      </span>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${status.cls}`}
                    >
                      <StatusIcon className="h-3 w-3" />
                      {status.label}
                    </span>
                  </div>

                  <h3 className="text-base font-extrabold text-slate-900 leading-snug">
                    {bi(item.title)}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    {bi(item.description)}
                  </p>

                  {/* Allocation vs Spent Progress */}
                  <div className="mt-4 rounded-xl bg-ivory-100 border border-ivory-200 p-3.5">
                    <div className="flex items-end justify-between gap-2 text-xs mb-2">
                      <div>
                        <span className="text-slate-500">{t('budget.spent')}: </span>
                        <span className="font-extrabold text-slate-900">
                          {formatCompactNpr(item.spentNpr, lang)}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-slate-500">{t('budget.allocated')}: </span>
                        <span className="font-extrabold text-nepal-blue">
                          {formatCompactNpr(item.allocatedNpr, lang)}
                        </span>
                      </div>
                    </div>

                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-ivory-300/80">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          pct >= 90
                            ? 'bg-nepal-emerald'
                            : pct >= 50
                              ? 'bg-nepal-blue'
                              : 'bg-nepal-gold'
                        }`}
                        style={{ width: `${Math.min(pct, 100)}%` }}
                      />
                    </div>
                    <p className="mt-1.5 text-right text-[11px] font-extrabold text-slate-600">
                      {num(pct)}% {t('budget.utilization')}
                    </p>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-ivory-200 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600 font-medium">
                  <div className="flex items-center gap-1.5 truncate">
                    <Users className="h-3.5 w-3.5 text-nepal-crimson shrink-0" />
                    <span className="truncate">{bi(item.beneficiaries)}</span>
                  </div>
                  <div className="flex items-center gap-1.5 truncate">
                    <Building2 className="h-3.5 w-3.5 text-nepal-blue shrink-0" />
                    <span className="truncate">{bi(item.contractor)}</span>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}
    </motion.section>
  );
}
