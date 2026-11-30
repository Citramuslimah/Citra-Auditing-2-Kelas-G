import React from 'react';
import { FileText, Layers, ShieldAlert, X } from 'lucide-react';
import { FLOW_STAGES, ZONES } from '../data/factoryData';
import { FlowStageId, ZoneId } from '../types/factory';

interface ZoneInspectorCardProps {
  activeZone: ZoneId;
  activeFlow: FlowStageId;
  onCloseZone: () => void;
  onCloseFlow: () => void;
}

export const ZoneInspectorCard: React.FC<ZoneInspectorCardProps> = ({
  activeZone,
  activeFlow,
  onCloseZone,
  onCloseFlow,
}) => {
  const zone = activeZone !== 'overview' ? ZONES.find((z) => z.id === activeZone) : undefined;
  const flow = activeFlow !== 'all' ? FLOW_STAGES.find((f) => f.id === activeFlow) : undefined;

  if (!zone && !flow) return null;

  return (
    <div className="fixed top-16 left-4 z-10 w-[min(370px,90vw)] max-h-[calc(100vh-190px)] overflow-y-auto custom-scroll rounded-xl bg-[#FAF8F4]/96 border border-[#14181F]/15 shadow-xl text-[#14181F] pointer-events-auto">
      {zone && (
        <div className="p-4">
          <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#14181F]/10">
            <div>
              <div className="flex items-center gap-2 text-[11px] font-mono-num text-[#64748B]">
                <span className="font-semibold" style={{ color: zone.accentHex }}>
                  {zone.code}
                </span>
                <span aria-hidden="true">·</span>
                <span>{zone.subtitle}</span>
              </div>
              <h2 className="font-display text-lg font-bold tracking-tight text-[#14181F] mt-0.5">
                {zone.title}
              </h2>
            </div>
            <button
              type="button"
              onClick={onCloseZone}
              className="p-1 rounded-md text-[#64748B] hover:text-[#14181F] hover:bg-[#14181F]/5 transition-colors cursor-pointer"
              aria-label="Tutup Detail Zona"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs leading-relaxed text-[#334155] mt-3">{zone.functionDesc}</p>

          <div className="mt-3.5 pt-3 border-t border-[#14181F]/10">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#14181F] mb-1.5">
              <Layers className="w-3.5 h-3.5 text-[#64748B]" />
              <span>Visualisasi Fisik &amp; Material</span>
            </div>
            <ul className="space-y-1 text-xs text-[#475569] list-disc pl-4">
              {zone.visualFeatures.map((feat, idx) => (
                <li key={idx}>{feat}</li>
              ))}
            </ul>
            <div className="mt-2 text-[11px] text-[#64748B] font-mono-num">
              Material: {zone.materialsHandled.join(' · ')}
            </div>
          </div>

          <div className="mt-3.5 pt-3 border-t border-[#14181F]/10">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0F766E] mb-1.5">
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Titik Kontrol Audit</span>
            </div>
            <ul className="space-y-1 text-xs text-[#334155] list-disc pl-4">
              {zone.auditControls.map((ctrl, idx) => (
                <li key={idx}>{ctrl}</li>
              ))}
            </ul>
          </div>

          <div className="mt-3.5 pt-3 border-t border-[#14181F]/10">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#14181F] mb-1">
              <FileText className="w-3.5 h-3.5 text-[#64748B]" />
              <span>Dokumen Sumber Kunci</span>
            </div>
            <p className="text-xs font-mono-num text-[#475569]">{zone.keyDocuments.join(' · ')}</p>
          </div>
        </div>
      )}

      {flow && (
        <div className={`p-4 ${zone ? 'border-t border-[#14181F]/15 bg-[#F2EFE7]' : ''}`}>
          <div className="flex items-start justify-between gap-2 pb-2 border-b border-[#14181F]/10">
            <div>
              <div className="text-[11px] font-mono-num text-[#64748B]">
                <span className="font-semibold" style={{ color: flow.accentHex }}>
                  ALUR {flow.stepNumber}
                </span>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span>{flow.testType}</span>
              </div>
              <h3 className="font-display text-base font-bold text-[#14181F]">{flow.title}</h3>
            </div>
            <button
              type="button"
              onClick={onCloseFlow}
              className="p-1 rounded-md text-[#64748B] hover:text-[#14181F] hover:bg-[#14181F]/5 cursor-pointer"
              aria-label="Reset Filter Alur"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs font-mono-num font-medium text-[#14181F] mt-2">{flow.routeLabel}</p>
          <p className="text-xs text-[#334155] mt-1.5 leading-relaxed">{flow.auditFocus}</p>
          <p className="text-[11px] font-mono-num text-[#0F766E] mt-2">
            Dokumen: {flow.documents.join(' + ')}
          </p>
        </div>
      )}
    </div>
  );
};
