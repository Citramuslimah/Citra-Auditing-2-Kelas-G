import React from 'react';
import {
  ChevronDown,
  ChevronUp,
  Compass,
  Pause,
  Play,
  ShieldCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { FLOW_STAGES, ZONES } from '../data/factoryData';
import { FlowStageId, InteractionMode, ZoneId } from '../types/factory';

interface BottomDockProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mode: InteractionMode;
  onChangeMode: (mode: InteractionMode) => void;
  activeZone: ZoneId;
  onSelectZone: (zone: ZoneId) => void;
  activeFlow: FlowStageId;
  onSelectFlow: (flow: FlowStageId) => void;
  simSpeed: number;
  onChangeSpeed: (speed: number) => void;
  muted: boolean;
  onToggleMute: () => void;
  onPauseGame: () => void;
}

const ZONE_LABELS: Record<ZoneId, string> = {
  overview: 'Semua Zona',
  raw_warehouse: '1. Bahan Baku',
  dept_1: '2A. Dept I',
  dept_2: '2B. Dept II',
  wip_warehouse: '3. Gudang WIP',
  dept_3: '2C. Dept III',
  finished_warehouse: '4. Barang Jadi',
};

export const BottomDock: React.FC<BottomDockProps> = ({
  collapsed,
  onToggleCollapse,
  mode,
  onChangeMode,
  activeZone,
  onSelectZone,
  activeFlow,
  onSelectFlow,
  simSpeed,
  onChangeSpeed,
  muted,
  onToggleMute,
  onPauseGame,
}) => {
  return (
    <div
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center pointer-events-none transition-transform duration-200"
      style={{
        width: 'min(960px, 95vw)',
        transform: collapsed ? 'translate(-50%, calc(100% - 30px))' : 'translate(-50%, 0)',
      }}
    >
      {/* Collapse / Expand tab attached to top edge of dock */}
      <button
        type="button"
        onClick={onToggleCollapse}
        className="pointer-events-auto inline-flex items-center gap-1.5 px-3.5 py-1 rounded-t-lg bg-[#14181F]/95 border border-b-0 border-white/15 text-[11px] font-medium text-[#E2E8F0] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
      >
        {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        <span>{collapsed ? 'Tampilkan Kontrol (H)' : 'Sembunyikan Kontrol (H)'}</span>
      </button>

      {/* Main Consolidated Control Dock (solid dark surface, zero backdrop-filter) */}
      <div className="pointer-events-auto w-full rounded-xl bg-[#14181F]/95 border border-white/15 shadow-2xl px-3.5 py-2.5 text-[#F8FAFC]">
        {/* Row 1: Mode Switch + Zone Camera Presets + Utility Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
          {/* Segmented Mode Switch */}
          <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[#1E242E] border border-white/10">
            <button
              type="button"
              onClick={() => onChangeMode('explore')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                mode === 'explore' ? 'bg-[#C86D3B] text-white' : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Eksplorasi</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeMode('audit')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                mode === 'audit' ? 'bg-[#0F766E] text-white' : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Misi Audit</span>
            </button>
          </div>

          {/* Zone Camera Focus Selector */}
          <div className="flex items-center gap-1 overflow-x-auto custom-scroll py-0.5">
            {(['overview', ...ZONES.map((z) => z.id)] as ZoneId[]).map((zId) => (
              <button
                key={zId}
                type="button"
                onClick={() => onSelectZone(zId)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  activeZone === zId
                    ? 'bg-[#F8FAFC] text-[#14181F]'
                    : 'bg-[#1E242E] text-[#CBD5E1] hover:bg-[#2A3240]'
                }`}
              >
                {ZONE_LABELS[zId]}
              </button>
            ))}
          </div>

          {/* Speed, Mute, Pause */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onChangeSpeed(simSpeed === 0 ? 1 : simSpeed === 1 ? 2 : 0)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#1E242E] hover:bg-[#2A3240] text-xs font-mono-num text-[#E2E8F0] cursor-pointer whitespace-nowrap"
              title="Kecepatan Arus Simulasi"
            >
              {simSpeed === 0 ? <Pause className="w-3 h-3 text-[#F59E0B]" /> : <Play className="w-3 h-3 text-[#34D399]" />}
              <span>{simSpeed === 0 ? 'Jeda' : `${simSpeed}x`}</span>
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              className="p-1.5 rounded-md bg-[#1E242E] hover:bg-[#2A3240] text-[#E2E8F0] cursor-pointer"
              aria-label={muted ? 'Aktifkan Suara' : 'Bisukan Suara'}
              title={muted ? 'Aktifkan Suara' : 'Bisukan Suara'}
            >
              {muted ? <VolumeX className="w-3.5 h-3.5 text-[#94A3B8]" /> : <Volume2 className="w-3.5 h-3.5 text-[#E2E8F0]" />}
            </button>

            <button
              type="button"
              onClick={onPauseGame}
              className="px-2.5 py-1 rounded-md bg-[#1E242E] hover:bg-[#2A3240] text-xs font-medium text-[#CBD5E1] cursor-pointer whitespace-nowrap"
            >
              Menu
            </button>
          </div>
        </div>

        {/* Row 2: 5-Stage Transaction & Document Flow Filter */}
        <div className="pt-2 flex items-center gap-1.5 overflow-x-auto custom-scroll">
          <span className="text-[11px] text-[#94A3B8] font-medium whitespace-nowrap shrink-0 mr-1">
            Alur Dokumen:
          </span>
          <button
            type="button"
            onClick={() => onSelectFlow('all')}
            className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeFlow === 'all'
                ? 'bg-[#334155] text-white border border-white/25'
                : 'text-[#94A3B8] hover:text-white hover:bg-[#1E242E]'
            }`}
          >
            Semua Arus
          </button>
          {FLOW_STAGES.map((flow) => (
            <button
              key={flow.id}
              type="button"
              onClick={() => onSelectFlow(flow.id)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeFlow === flow.id
                  ? 'text-white border border-white/30'
                  : 'text-[#CBD5E1] bg-[#1E242E]/70 hover:bg-[#2A3240]'
              }`}
              style={activeFlow === flow.id ? { backgroundColor: flow.accentHex } : undefined}
            >
              <span className="font-mono-num text-[11px] opacity-85">{flow.stepNumber}.</span>
              <span>{flow.title}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
