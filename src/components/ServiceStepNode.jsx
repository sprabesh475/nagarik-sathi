import React, { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import {
  Banknote,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileCheck2,
  Globe,
  Sparkles,
} from 'lucide-react';
import { formatNpr, useLanguage } from '../context/LanguageContext';

const CATEGORY_STYLES = {
  online: {
    bar: 'bg-nepal-blue',
    badge: 'bg-nepal-blueSoft text-nepal-blue border-nepal-blue/20',
    icon: Globe,
  },
  office: {
    bar: 'bg-slate-700',
    badge: 'bg-ivory-200 text-slate-700 border-ivory-300',
    icon: Building2,
  },
  payment: {
    bar: 'bg-nepal-gold',
    badge: 'bg-nepal-goldSoft text-amber-900 border-amber-200',
    icon: Banknote,
  },
  exam: {
    bar: 'bg-indigo-600',
    badge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    icon: ClipboardCheck,
  },
  decision: {
    bar: 'bg-nepal-crimson',
    badge: 'bg-nepal-crimsonSoft text-nepal-crimson border-nepal-crimson/20',
    icon: Sparkles,
  },
  pickup: {
    bar: 'bg-nepal-emerald',
    badge: 'bg-nepal-emeraldSoft text-nepal-emerald border-emerald-200',
    icon: CheckCircle2,
  },
};

function ServiceStepNode({ data, selected }) {
  const { lang, bi, t, num } = useLanguage();
  const { node, docProgress, isSelected } = data;
  const style = CATEGORY_STYLES[node.category] || CATEGORY_STYLES.office;
  const Icon = style.icon;
  const active = selected || isSelected;
  const allDocsDone = docProgress.total > 0 && docProgress.done === docProgress.total;
  const someDocsDone = docProgress.done > 0 && docProgress.done < docProgress.total;

  return (
    <div
      className={`group relative w-[270px] overflow-hidden rounded-2xl border bg-white/95 backdrop-blur-sm text-left transition-all duration-200 ${
        active
          ? 'border-nepal-blue ring-4 ring-nepal-blue/15 shadow-elevated scale-[1.02]'
          : allDocsDone
            ? 'border-emerald-300/90 shadow-civic hover:shadow-elevated'
            : 'border-ivory-300 shadow-civic hover:border-nepal-blue/50 hover:shadow-elevated'
      }`}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="!h-2.5 !w-2.5 !border-2 !border-white !bg-slate-400"
      />

      {/* Left category accent bar */}
      <div
        className={`absolute inset-y-0 left-0 w-1.5 ${
          allDocsDone ? 'bg-nepal-emerald' : style.bar
        }`}
      />

      <div className="pl-4 pr-3.5 py-3">
        {/* Top metadata row with live Ready / In Progress badge */}
        <div className="flex items-center justify-between gap-1.5 mb-1.5">
          <span
            className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-bold ${style.badge}`}
          >
            <Icon className="h-3 w-3" />
            {t('services.stepLabel')} {num(node.stepNumber)}
          </span>

          {allDocsDone ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-nepal-emeraldSoft px-2 py-0.5 text-[10px] font-extrabold text-nepal-emerald">
              {t('services.readyBadge')}
            </span>
          ) : someDocsDone ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-nepal-goldSoft px-2 py-0.5 text-[10px] font-extrabold text-amber-900">
              {t('services.inProgressBadge')} ({num(docProgress.done)}/{num(docProgress.total)})
            </span>
          ) : (
            docProgress.total > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-ivory-200 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                <FileCheck2 className="h-3 w-3" />
                {num(docProgress.done)}/{num(docProgress.total)}
              </span>
            )
          )}
        </div>

        {/* Title */}
        <h4 className="text-[14px] font-extrabold leading-snug text-slate-900 group-hover:text-nepal-blue transition-colors">
          {bi(node.title)}
        </h4>

        {/* Short hint */}
        {node.shortHint && (
          <p className="mt-1 text-[12px] text-slate-500 truncate">{bi(node.shortHint)}</p>
        )}

        {/* Fee & time footer */}
        <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-ivory-200 pt-2 text-[11px] font-medium text-slate-600">
          <span className="inline-flex items-center gap-1 font-bold text-slate-800">
            <Banknote className="h-3.5 w-3.5 text-nepal-crimson" />
            {formatNpr(node.feeNpr, lang)}
          </span>
          <span className="inline-flex items-center gap-1 text-slate-500 truncate">
            <Clock className="h-3 w-3 shrink-0" />
            <span className="truncate">{bi(node.estimatedTime)}</span>
          </span>
        </div>
      </div>

      <Handle
        type="source"
        position={Position.Bottom}
        className="!h-2.5 !w-2.5 !border-2 !border-white !bg-nepal-blue"
      />
    </div>
  );
}

export default memo(ServiceStepNode);
