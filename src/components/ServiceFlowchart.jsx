import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Background,
  Controls,
  MarkerType,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  Banknote,
  BookOpenCheck,
  Car,
  Clock,
  FileCheck2,
  Maximize2,
  MousePointerClick,
  Printer,
  RotateCcw,
  Shield,
} from 'lucide-react';
import { formatNpr, useLanguage } from '../context/LanguageContext';
import ServiceStepNode from './ServiceStepNode';
import StepDetailDrawer from './StepDetailDrawer';

const SERVICE_ICONS = {
  passport: BookOpenCheck,
  shield: Shield,
  car: Car,
};

const nodeTypes = {
  serviceStep: ServiceStepNode,
};

function FlowchartCanvas({
  service,
  selectedNodeId,
  onSelectNode,
  getNodeProgress,
}) {
  const { bi, lang, t } = useLanguage();
  const { fitView } = useReactFlow();

  const nodes = useMemo(() => {
    if (!service?.nodes) return [];
    return service.nodes.map((node) => ({
      id: node.id,
      type: 'serviceStep',
      position: node.position,
      data: {
        node,
        docProgress: getNodeProgress(node),
        isSelected: node.id === selectedNodeId,
      },
      draggable: false,
    }));
  }, [service, selectedNodeId, getNodeProgress, lang]);

  const edges = useMemo(() => {
    if (!service?.edges) return [];
    return service.edges.map((edge) => {
      const isUrgent = edge.variant === 'urgent';
      const isPrimary = edge.variant === 'primary';
      const stroke = isUrgent ? '#C8102E' : isPrimary ? '#0F2B5B' : '#64748b';

      return {
        id: edge.id,
        source: edge.source,
        target: edge.target,
        type: 'smoothstep',
        animated: Boolean(edge.animated) || isPrimary,
        className: isUrgent ? 'urgent-glow' : isPrimary ? 'primary-glow' : '',
        label: edge.label ? bi(edge.label) : undefined,
        labelStyle: {
          fill: isUrgent ? '#9E0B23' : '#0F2B5B',
          fontWeight: 700,
          fontSize: 11,
        },
        labelBgStyle: {
          fill: isUrgent ? '#FFF0F2' : '#ffffff',
          fillOpacity: 0.96,
          stroke: isUrgent ? '#fecdd3' : '#dbe3f0',
          strokeWidth: 1,
        },
        labelBgPadding: [7, 3.5],
        labelBgBorderRadius: 8,
        style: {
          stroke,
          strokeWidth: isUrgent ? 2.6 : isPrimary ? 2.3 : 1.8,
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: stroke,
          width: 18,
          height: 18,
        },
      };
    });
  }, [service, bi]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fitView({ padding: 0.2, duration: 360 });
    }, 70);
    return () => clearTimeout(timer);
  }, [service?.id, fitView]);

  const handleNodeClick = useCallback(
    (_event, rfNode) => {
      onSelectNode(rfNode.id);
    },
    [onSelectNode]
  );

  return (
    <div className="relative h-[540px] sm:h-[600px] lg:h-[645px] w-full rounded-3xl border border-ivory-300 bg-gradient-to-br from-white/90 via-ivory-50/90 to-nepal-blueSoft/40 overflow-hidden shadow-civic">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodeClick={handleNodeClick}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        minZoom={0.45}
        maxZoom={1.55}
        nodesConnectable={false}
        elementsSelectable
        proOptions={{ hideAttribution: true }}
      >
        <Background color="#d6cfc3" gap={22} size={1.25} />
        <Controls
          showInteractive={false}
          className="!rounded-xl !border !border-ivory-300 !bg-white/95 !shadow-md"
        />
        <MiniMap
          className="hidden sm:block !rounded-xl !border !border-ivory-300 !bg-white/95 !shadow-md"
          maskColor="rgba(15, 43, 91, 0.08)"
          nodeColor={(n) => {
            const prog = n.data?.docProgress;
            if (prog?.total > 0 && prog.done === prog.total) return '#059669';
            const cat = n.data?.node?.category;
            if (cat === 'decision') return '#C8102E';
            if (cat === 'pickup') return '#059669';
            if (cat === 'payment') return '#D97706';
            return '#0F2B5B';
          }}
        />
      </ReactFlow>

      {/* Top-right floating Fit View button */}
      <button
        type="button"
        onClick={() => fitView({ padding: 0.2, duration: 350 })}
        className="absolute right-3.5 top-3.5 z-10 inline-flex items-center gap-1.5 rounded-xl border border-ivory-300 bg-white/95 px-3 py-1.5 text-xs font-bold text-nepal-blue shadow-sm hover:bg-nepal-blue hover:text-white transition-colors"
      >
        <Maximize2 className="h-3.5 w-3.5" />
        <span>{t('services.fitView')}</span>
      </button>
    </div>
  );
}

export default function ServiceFlowchart({
  services,
  loading,
  checkedMap,
  toggleDoc,
  setMultipleDocs,
  resetServiceDocs,
  getNodeProgress,
  getServiceProgress,
  onNodeSelected,
  onDrawerClosed,
  onChecklistCelebrate,
  onHearNode,
}) {
  const { lang, bi, t, num } = useLanguage();
  const [selectedServiceId, setSelectedServiceId] = useState('epassport');
  const [selectedNodeId, setSelectedNodeId] = useState(null);

  const activeService = useMemo(
    () => services.find((s) => s.id === selectedServiceId) || services[0] || null,
    [services, selectedServiceId]
  );

  const activeNode = useMemo(
    () => activeService?.nodes?.find((n) => n.id === selectedNodeId) || null,
    [activeService, selectedNodeId]
  );

  const handleSelectService = (id) => {
    setSelectedServiceId(id);
    setSelectedNodeId(null);
    if (onDrawerClosed) onDrawerClosed();
  };

  const handleSelectNode = (nodeId) => {
    setSelectedNodeId(nodeId);
    const found = activeService?.nodes?.find((n) => n.id === nodeId);
    if (found && onNodeSelected) {
      onNodeSelected(found, activeService);
    }
  };

  const handleCloseDrawer = () => {
    setSelectedNodeId(null);
    if (onDrawerClosed) onDrawerClosed();
  };

  const handleToggleDocWithCelebrate = (docId, node) => {
    const wasChecked = Boolean(checkedMap[docId]);
    toggleDoc(docId);

    if (!wasChecked && node && activeService) {
      const nextMap = { ...checkedMap, [docId]: true };
      const nodeDocs = node.documents || [];
      const nodeCompleteNow =
        nodeDocs.length > 0 && nodeDocs.every((d) => Boolean(nextMap[d.id]));

      const allServiceDocs = activeService.nodes.flatMap((n) => n.documents || []);
      const serviceCompleteNow =
        allServiceDocs.length > 0 && allServiceDocs.every((d) => Boolean(nextMap[d.id]));

      if (serviceCompleteNow) {
        onChecklistCelebrate?.(true, activeService);
      } else if (nodeCompleteNow) {
        onChecklistCelebrate?.(false, activeService, node);
      }
    }
  };

  const handleSetMultipleWithCelebrate = (docIds, value, node) => {
    setMultipleDocs(docIds, value);
    if (value && node && activeService) {
      const nextMap = { ...checkedMap };
      docIds.forEach((id) => {
        nextMap[id] = true;
      });
      const allServiceDocs = activeService.nodes.flatMap((n) => n.documents || []);
      const serviceCompleteNow =
        allServiceDocs.length > 0 && allServiceDocs.every((d) => Boolean(nextMap[d.id]));
      onChecklistCelebrate?.(serviceCompleteNow, activeService, node);
    }
  };

  const handlePrintChecklist = () => {
    if (!activeService) return;
    const printWin = window.open('', '_blank', 'width=820,height=920');
    if (!printWin) return;

    const totalFeeEstimate =
      activeService.id === 'epassport'
        ? 5000
        : activeService.nodes.reduce((sum, n) => sum + (Number(n.feeNpr) || 0), 0);

    const rowsHtml = activeService.nodes
      .map((n) => {
        const docsList = (n.documents || [])
          .map((d) => {
            const done = Boolean(checkedMap[d.id]);
            return `<li style="margin:4px 0;font-size:13px;">${done ? '☑' : '☐'} ${bi(d.label)} <span style="color:#64748b;font-size:11px;">(${d.required ? t('drawer.requiredBadge') : t('drawer.optionalBadge')})</span></li>`;
          })
          .join('');
        return `
          <div style="border:1px solid #e2e8f0;border-radius:12px;padding:14px;margin-bottom:12px;page-break-inside:avoid;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
              <strong style="color:#0F2B5B;font-size:15px;">${t('services.stepLabel')} ${num(n.stepNumber)}: ${bi(n.title)}</strong>
              <span style="font-weight:700;color:#C8102E;font-size:13px;">${formatNpr(n.feeNpr, lang)}</span>
            </div>
            <div style="font-size:12px;color:#475569;margin-bottom:8px;">${bi(n.office)} • ${bi(n.estimatedTime)}</div>
            <ul style="list-style:none;padding-left:0;margin:0;">${docsList}</ul>
          </div>
        `;
      })
      .join('');

    printWin.document.write(`
      <!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>${bi(activeService.title)} — ${t('services.printHeader')}</title>
          <style>
            body { font-family: 'Plus Jakarta Sans', 'Noto Sans Devanagari', system-ui, sans-serif; color: #0f172a; padding: 28px; max-width: 780px; margin: 0 auto; }
            @media print { button { display: none; } }
          </style>
        </head>
        <body>
          <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #0F2B5B;padding-bottom:14px;margin-bottom:18px;">
            <div>
              <div style="font-size:12px;font-weight:700;color:#C8102E;text-transform:uppercase;">${t('brandName')} • ${t('services.printHeader')}</div>
              <h1 style="margin:4px 0 2px;font-size:22px;color:#0F2B5B;">${bi(activeService.title)}</h1>
              <div style="font-size:13px;color:#475569;">${bi(activeService.subtitle)}</div>
            </div>
            <div style="text-align:right;">
              <div style="font-size:11px;color:#64748b;font-weight:700;text-transform:uppercase;">${t('services.totalEstFeeLabel')}</div>
              <div style="font-size:18px;font-weight:800;color:#C8102E;">${bi(activeService.feeRange)}</div>
              <div style="font-size:11px;color:#475569;">(Base: ${formatNpr(totalFeeEstimate, lang)})</div>
            </div>
          </div>
          ${rowsHtml}
          <div style="margin-top:20px;font-size:11px;color:#64748b;text-align:center;border-top:1px solid #e2e8f0;padding-top:10px;">
            ${t('services.printFooter')}
          </div>
          <script>window.onload = () => { window.print(); };</script>
        </body>
      </html>
    `);
    printWin.document.close();
  };

  if (loading || !activeService) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 rounded-2xl bg-ivory-200" />
          ))}
        </div>
        <div className="h-[520px] rounded-3xl bg-ivory-200" />
      </div>
    );
  }

  const serviceProgress = getServiceProgress(activeService);

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className="space-y-5"
    >
      {/* Header + Action Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-nepal-blue">
            {t('services.heading')}
          </h2>
          <p className="mt-1 text-sm text-slate-600 max-w-2xl">{t('services.subheading')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={handlePrintChecklist}
            className="inline-flex items-center gap-1.5 rounded-xl border border-nepal-blue/25 bg-white px-3.5 py-2 text-xs font-bold text-nepal-blue shadow-sm hover:bg-nepal-blue hover:text-white transition-colors"
          >
            <Printer className="h-3.5 w-3.5" />
            {t('services.printChecklist')}
          </button>

          {serviceProgress.done > 0 && (
            <button
              type="button"
              onClick={() => resetServiceDocs(activeService)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-ivory-300 bg-white px-3 py-2 text-xs font-bold text-slate-600 hover:border-nepal-crimson/40 hover:text-nepal-crimson transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {t('services.resetChecklist')}
            </button>
          )}
        </div>
      </div>

      {/* 3 Service Selector Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {services.map((svc) => {
          const Icon = SERVICE_ICONS[svc.icon] || BookOpenCheck;
          const isSelected = svc.id === activeService.id;
          const prog = getServiceProgress(svc);

          return (
            <motion.button
              key={svc.id}
              type="button"
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.985 }}
              onClick={() => handleSelectService(svc.id)}
              className={`group relative flex flex-col justify-between rounded-2xl border-2 p-4 text-left transition-all ${
                isSelected
                  ? 'border-nepal-blue bg-white ring-4 ring-nepal-blue/10 shadow-elevated'
                  : 'border-ivory-300 bg-white/85 hover:border-nepal-blue/40 hover:bg-white shadow-civic'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl transition-colors ${
                      isSelected
                        ? 'bg-gradient-to-br from-nepal-blue to-nepal-blueDark text-white shadow-sm'
                        : 'bg-ivory-200 text-nepal-blue group-hover:bg-nepal-blueSoft'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="flex items-center gap-1.5">
                    {prog.pct === 100 && (
                      <span className="rounded-full bg-nepal-emeraldSoft border border-emerald-200 px-2 py-0.5 text-[10px] font-extrabold text-nepal-emerald">
                        {t('services.readyBadge')}
                      </span>
                    )}
                    <span className="rounded-md bg-ivory-200 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-600">
                      {svc.code}
                    </span>
                  </div>
                </div>

                <h3 className="mt-3 text-base font-extrabold text-slate-900 leading-snug">
                  {bi(svc.title)}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 line-clamp-1">{bi(svc.subtitle)}</p>
              </div>

              {/* Mini document readiness bar */}
              <div className="mt-3.5 pt-3 border-t border-ivory-200">
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-600 mb-1.5">
                  <span className="inline-flex items-center gap-1">
                    <FileCheck2 className="h-3.5 w-3.5 text-nepal-emerald" />
                    {t('services.docsReady')}
                  </span>
                  <span>
                    {num(prog.done)}/{num(prog.total)} ({num(prog.pct)}%)
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-ivory-200">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      prog.pct === 100
                        ? 'bg-nepal-emerald'
                        : 'bg-gradient-to-r from-nepal-crimson to-nepal-gold'
                    }`}
                    style={{ width: `${prog.pct}%` }}
                  />
                </div>
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Active Service Overview Strip */}
      <div className="rounded-2xl border border-ivory-300 bg-white/95 backdrop-blur p-4 sm:p-5 shadow-civic">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-nepal-crimson" />
              <h3 className="text-base font-extrabold text-nepal-blue">
                {bi(activeService.title)}
              </h3>
            </div>
            <p className="text-sm text-slate-600">{bi(activeService.summary)}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="inline-flex items-center gap-1.5 rounded-xl bg-nepal-crimsonSoft border border-nepal-crimson/15 px-3 py-1.5 text-xs font-bold text-nepal-crimson">
              <Banknote className="h-3.5 w-3.5" />
              <span>{t('services.estFee')}:</span>
              <span>{bi(activeService.feeRange)}</span>
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-xl bg-nepal-blueSoft border border-nepal-blue/15 px-3 py-1.5 text-xs font-bold text-nepal-blue">
              <Clock className="h-3.5 w-3.5" />
              <span>{t('services.estTime')}:</span>
              <span>{bi(activeService.totalEstimatedTime)}</span>
            </div>
          </div>
        </div>

        {/* Interactive Guide Hint */}
        <div className="mt-3.5 flex items-center gap-2 rounded-xl bg-gradient-to-r from-nepal-blueSoft via-ivory-50 to-nepal-goldSoft border border-ivory-300 px-3.5 py-2 text-xs font-bold text-nepal-blue">
          <MousePointerClick className="h-4 w-4 text-nepal-crimson shrink-0" />
          <span>{t('services.tapHint')}</span>
        </div>
      </div>

      {/* Interactive React Flow Canvas */}
      <ReactFlowProvider>
        <FlowchartCanvas
          service={activeService}
          selectedNodeId={selectedNodeId}
          onSelectNode={handleSelectNode}
          getNodeProgress={getNodeProgress}
        />
      </ReactFlowProvider>

      {/* Node Detail Drawer */}
      <StepDetailDrawer
        node={activeNode}
        service={activeService}
        checkedMap={checkedMap}
        onToggleDoc={handleToggleDocWithCelebrate}
        onSetMultipleDocs={handleSetMultipleWithCelebrate}
        onSelectNode={handleSelectNode}
        onHearNode={onHearNode}
        onClose={handleCloseDrawer}
      />
    </motion.section>
  );
}
