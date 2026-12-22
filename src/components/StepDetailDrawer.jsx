import React, { useEffect } from 'react';
import {
  Banknote,
  Building2,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Lightbulb,
  RotateCcw,
  ShieldCheck,
  Volume2,
  X,
} from 'lucide-react';
import { formatNpr, useLanguage } from '../context/LanguageContext';

export default function StepDetailDrawer({
  node,
  service,
  checkedMap,
  onToggleDoc,
  onSetMultipleDocs,
  onSelectNode,
  onHearNode,
  onClose,
}) {
  const { lang, bi, t, num } = useLanguage();

  useEffect(() => {
    if (!node) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [node, onClose]);

  if (!node || !service) return null;

  const docs = node.documents || [];
  const doneCount = docs.filter((d) => Boolean(checkedMap[d.id])).length;
  const progressPct = docs.length ? Math.round((doneCount / docs.length) * 100) : 0;

  const currentIndex = service.nodes.findIndex((n) => n.id === node.id);
  const prevNode = currentIndex > 0 ? service.nodes[currentIndex - 1] : null;
  const nextNode =
    currentIndex >= 0 && currentIndex < service.nodes.length - 1
      ? service.nodes[currentIndex + 1]
      : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-stretch md:justify-end bg-nepal-blueDark/30 backdrop-blur-[2px] animate-fadeIn"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={bi(node.title)}
    >
      <div
        className="relative flex w-full max-h-[88vh] md:max-h-none md:h-full md:w-[465px] flex-col rounded-t-3xl md:rounded-none md:rounded-l-3xl bg-ivory-50 shadow-drawer overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile drag bar */}
        <div className="flex justify-center pt-2.5 pb-1 md:hidden">
          <div className="h-1.5 w-12 rounded-full bg-ivory-300" />
        </div>

        {/* Drawer Header */}
        <div className="border-b border-ivory-300 bg-gradient-to-r from-nepal-blueSoft via-white to-nepal-crimsonSoft/60 px-5 py-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <span className="inline-flex items-center rounded-full bg-nepal-blue px-2.5 py-0.5 text-xs font-bold text-white">
                  {t('services.stepLabel')} {num(node.stepNumber)}
                </span>
                <span className="text-xs font-bold text-slate-500">{bi(service.title)}</span>
              </div>
              <h3 className="text-lg font-extrabold text-slate-900 leading-snug">
                {bi(node.title)}
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={t('drawer.close')}
              className="rounded-xl p-2 text-slate-500 hover:bg-ivory-200 hover:text-slate-900 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {onHearNode && (
            <button
              type="button"
              onClick={() => onHearNode(node)}
              className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-nepal-crimson/20 bg-white px-3 py-1.5 text-xs font-bold text-nepal-crimson shadow-sm hover:bg-nepal-crimson hover:text-white transition-colors"
            >
              <Volume2 className="h-3.5 w-3.5" />
              {t('drawer.hearStep')}
            </button>
          )}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {/* Quick Facts Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-2xl border border-ivory-300 bg-white p-3.5 shadow-sm">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">
                <Banknote className="h-3.5 w-3.5 text-nepal-crimson" />
                {t('drawer.estimatedFee')}
              </div>
              <p className="mt-1 text-base font-extrabold text-slate-900">
                {formatNpr(node.feeNpr, lang)}
              </p>
              {node.feeNote && (
                <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">{bi(node.feeNote)}</p>
              )}
            </div>

            <div className="rounded-2xl border border-ivory-300 bg-white p-3.5 shadow-sm">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">
                <Clock className="h-3.5 w-3.5 text-nepal-blue" />
                {t('drawer.estimatedTime')}
              </div>
              <p className="mt-1 text-base font-extrabold text-slate-900">
                {bi(node.estimatedTime)}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">{bi(node.shortHint)}</p>
            </div>
          </div>

          {/* Office / Counter */}
          <div className="rounded-2xl border border-nepal-blue/15 bg-nepal-blueSoft/70 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-nepal-blue">
              <Building2 className="h-3.5 w-3.5" />
              {t('drawer.officeCounter')}
            </div>
            <p className="mt-1 text-sm font-bold text-slate-900 leading-relaxed">
              {bi(node.office)}
            </p>
          </div>

          {/* Step Description */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              {t('drawer.description')}
            </h4>
            <p className="text-sm leading-relaxed text-slate-700">{bi(node.description)}</p>
          </div>

          {/* Required Documents Interactive Checklist */}
          <div className="rounded-2xl border border-ivory-300 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-nepal-crimson" />
                <h4 className="text-sm font-extrabold text-slate-900">
                  {t('drawer.requiredDocs')}
                </h4>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                  progressPct === 100
                    ? 'bg-nepal-emeraldSoft text-nepal-emerald'
                    : 'bg-ivory-200 text-slate-700'
                }`}
              >
                {num(doneCount)} / {num(docs.length)}
              </span>
            </div>

            {/* Progress bar */}
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-ivory-200 mb-3.5">
              <div
                className="h-full rounded-full bg-gradient-to-r from-nepal-blue via-nepal-gold to-nepal-emerald transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <ul className="space-y-2">
              {docs.map((doc) => {
                const checked = Boolean(checkedMap[doc.id]);
                return (
                  <li key={doc.id}>
                    <label
                      className={`flex items-start gap-3 rounded-xl border p-2.5 cursor-pointer transition-all ${
                        checked
                          ? 'border-emerald-200 bg-nepal-emeraldSoft/70'
                          : 'border-ivory-300 hover:border-nepal-blue/40 hover:bg-ivory-50'
                      }`}
                    >
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={checked}
                        onClick={() => onToggleDoc(doc.id, node)}
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                          checked
                            ? 'border-nepal-emerald bg-nepal-emerald text-white'
                            : 'border-slate-300 bg-white text-transparent'
                        }`}
                      >
                        <Check className="h-3.5 w-3.5 stroke-[3]" />
                      </button>
                      <div
                        className="flex-1 min-w-0"
                        onClick={(e) => {
                          e.preventDefault();
                          onToggleDoc(doc.id, node);
                        }}
                      >
                        <p
                          className={`text-sm leading-snug ${
                            checked ? 'line-through text-slate-500' : 'text-slate-800 font-semibold'
                          }`}
                        >
                          {bi(doc.label)}
                        </p>
                        <span
                          className={`mt-1 inline-block rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            doc.required
                              ? 'bg-nepal-crimsonSoft text-nepal-crimson'
                              : 'bg-ivory-200 text-slate-600'
                          }`}
                        >
                          {doc.required ? t('drawer.requiredBadge') : t('drawer.optionalBadge')}
                        </span>
                      </div>
                    </label>
                  </li>
                );
              })}
            </ul>

            {docs.length > 0 && (
              <div className="mt-3 flex items-center justify-between gap-2 pt-2.5 border-t border-ivory-200">
                <button
                  type="button"
                  onClick={() =>
                    onSetMultipleDocs(
                      docs.map((d) => d.id),
                      true,
                      node
                    )
                  }
                  className="inline-flex items-center gap-1 text-xs font-bold text-nepal-emerald hover:text-emerald-800"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  {t('drawer.markAllReady')}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onSetMultipleDocs(
                      docs.map((d) => d.id),
                      false,
                      node
                    )
                  }
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800"
                >
                  <RotateCcw className="h-3 w-3" />
                  {t('drawer.clearAll')}
                </button>
              </div>
            )}

            <p className="mt-2.5 flex items-center gap-1.5 text-[11px] text-slate-500">
              <ShieldCheck className="h-3.5 w-3.5 text-nepal-emerald shrink-0" />
              {t('drawer.savedOfflineNote')}
            </p>
          </div>

          {/* Pro Tip */}
          {node.proTip && (
            <div className="rounded-2xl border border-amber-200 bg-nepal-goldSoft/90 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-amber-900">
                <Lightbulb className="h-4 w-4 text-nepal-gold" />
                {t('drawer.proTip')}
              </div>
              <p className="mt-1 text-sm text-amber-950/90 leading-relaxed">{bi(node.proTip)}</p>
            </div>
          )}
        </div>

        {/* Footer Prev/Next Step Nav */}
        <div className="border-t border-ivory-300 bg-white px-5 py-3 flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={!prevNode}
            onClick={() => prevNode && onSelectNode(prevNode.id)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-ivory-300 bg-ivory-50 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-ivory-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
            {t('drawer.prevStep')}
          </button>

          <button
            type="button"
            disabled={!nextNode}
            onClick={() => nextNode && onSelectNode(nextNode.id)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-nepal-blue px-3.5 py-2 text-xs font-bold text-white hover:bg-nepal-blueDark disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            {t('drawer.nextStep')}
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
