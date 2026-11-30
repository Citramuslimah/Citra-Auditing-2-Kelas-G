import React from 'react';
import { ArrowRight, Compass, ShieldCheck } from 'lucide-react';
import { InteractionMode } from '../types/factory';

interface TitleOverlayProps {
  onStart: (mode: InteractionMode) => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({ onStart }) => {
  return (
    <div className="fixed inset-0 z-20 flex items-center pointer-events-none">
      {/* Warm architectural gradient scrim on left side so live 3D factory stays visible on right */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(95deg, rgba(20, 24, 31, 0.94) 0%, rgba(20, 24, 31, 0.82) 42%, rgba(20, 24, 31, 0.18) 76%, rgba(20, 24, 31, 0.05) 100%)',
        }}
      />

      <div className="relative z-10 max-w-xl px-8 sm:px-14 py-10 pointer-events-auto text-[#F5F2EB]">
        {/* Bespoke inline SVG Isometric Sofa & Audit Ledger Emblem */}
        <div className="mb-6 flex items-center gap-4">
          <svg
            width="52"
            height="52"
            viewBox="0 0 56 56"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="shrink-0"
          >
            <polygon points="28,4 50,16 50,40 28,52 6,40 6,16" stroke="#C86D3B" strokeWidth="2" fill="#1C222B" />
            <polygon points="28,14 42,21.5 28,29 14,21.5" fill="#C86D3B" fillOpacity="0.9" />
            <polygon points="14,21.5 28,29 28,41 14,33.5" fill="#0F766E" fillOpacity="0.92" />
            <polygon points="42,21.5 28,29 28,41 42,33.5" fill="#D97706" fillOpacity="0.88" />
            <path d="M22 25L28 28L34 25" stroke="#FAF8F4" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          <div className="text-xs tracking-wide text-[#CBD5E1] font-mono-num">
            <span>PT. ABC</span>
            <span className="mx-2 text-[#64748B]" aria-hidden="true">·</span>
            <span>Manufaktur Mebel &amp; Sofa</span>
          </div>
        </div>

        <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight leading-[1.1] text-[#FAF8F4] mb-4 [text-wrap:balance]">
          Simulasi Pabrik Isometric 3D &amp; Audit Persediaan
        </h1>

        <p className="text-sm sm:text-base text-[#CBD5E1] leading-relaxed mb-7 max-w-lg">
          Telusuri tata letak fisik 6 zona operasional PT. ABC—dari Gudang Bahan Baku kayu dan{' '}
          <span className="italic text-[#F5F2EB]">fabrics</span>, tiga departemen produksi, penyangga WIP, hingga dok
          pengiriman terpisah—serta uji pengendalian internal dan dokumen audit lapangan.
        </p>

        {/* Clean metadata summary line (no pills) */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#94A3B8] font-mono-num mb-8">
          <span>6 Zona Terpisah</span>
          <span aria-hidden="true">·</span>
          <span>5 Alur Transaksi Kunci</span>
          <span aria-hidden="true">·</span>
          <span>6 Kasus Audit Lapangan</span>
        </div>

        <div className="flex flex-wrap items-center gap-3 mb-7">
          <button
            type="button"
            onClick={() => onStart('audit')}
            className="inline-flex items-center gap-2.5 px-6 py-3 rounded-lg bg-[#C86D3B] hover:bg-[#D97A47] active:translate-y-px text-white font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Mulai Misi Audit</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onStart('explore')}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#232934] hover:bg-[#2E3644] border border-white/15 text-[#F5F2EB] font-medium text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Compass className="w-4 h-4 text-[#38BDF8]" />
            <span>Eksplorasi Arus 3D</span>
          </button>
        </div>

        <p className="text-xs text-[#94A3B8] font-mono-num">
          Enter Mulai · Seret Orbit · Gulir Zoom · Klik Zona 3D · H Sembunyikan Panel
        </p>
      </div>
    </div>
  );
};
