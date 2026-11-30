import React from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react';
import {
  ANOMALIES_DATA,
  ENTITY_PROFILE,
  SPI_RECOMMENDATIONS,
  SPI_WEAKNESSES,
  computeReconciliation,
  evaluateAuditOpinion,
  formatIDR,
  type AnomalyItem,
  type AppliedAje,
  type AssertionItem,
  type AuditOpinionType,
} from '../data/auditData';

interface AssertionModalProps {
  assertion: AssertionItem;
  alreadyDone: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export const AssertionModal: React.FC<AssertionModalProps> = ({
  assertion,
  alreadyDone,
  onConfirm,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#002847]/60 p-4">
      <div className="animate-modal-pop w-full max-w-xl rounded-2xl border-2 border-[#FF6B35] bg-white shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between bg-[#004E89] px-5 py-4 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FF6B35] font-display text-sm font-extrabold">
              {assertion.code}
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#FFD166]">
                Pengujian Asersi Arens #{assertion.order}
              </p>
              <h3 className="font-display text-lg font-bold">
                {assertion.name} ({assertion.englishName})
              </h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-white/80 hover:bg-white/15 hover:text-white cursor-pointer"
            aria-label="Tutup"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="audit-scroll max-h-[65vh] space-y-3.5 overflow-y-auto p-5 text-sm text-slate-700">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#004E89]">
              Artefak Diperiksa
            </p>
            <p className="mt-0.5 font-semibold text-slate-900">
              {assertion.objectLabel}
            </p>
          </div>

          <div className="rounded-xl border border-[#004E89]/20 bg-[#E0F7FA]/45 p-3.5">
            <p className="text-xs font-bold uppercase tracking-wide text-[#004E89]">
              Pengendalian Kunci
            </p>
            <p className="mt-1 leading-relaxed">{assertion.keyControl}</p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-3">
              <p className="text-xs font-bold uppercase tracking-wide text-[#FF6B35]">
                Uji Pengendalian (TOC)
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                {assertion.toc}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3">
              <p className="text-xs font-bold uppercase tracking-wide text-[#004E89]">
                Uji Substantif (STOT)
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                {assertion.stot}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-[#FFD166] bg-[#FFD166]/20 p-3.5">
            <p className="text-xs font-bold uppercase tracking-wide text-[#9A6700]">
              Catatan Kertas Kerja Auditor
            </p>
            <p className="mt-1 text-xs font-medium leading-relaxed text-slate-800">
              {assertion.initialFinding}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-200 bg-slate-50 px-5 py-3.5">
          <button
            onClick={onClose}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            Tutup
          </button>
          <button
            onClick={onConfirm}
            className="flex items-center gap-2 rounded-xl bg-[#06D6A0] px-5 py-2.5 text-sm font-bold text-[#053328] shadow-sm hover:brightness-95 cursor-pointer"
          >
            <CheckCircle2 className="h-4 w-4" />
            {alreadyDone ? 'Sudah Terverifikasi' : 'Verifikasi & Catat Asersi (+10)'}
          </button>
        </div>
      </div>
    </div>
  );
};

interface AnomalyModalProps {
  anomaly: AnomalyItem;
  currentResolution?: 'applied' | 'ignored';
  onApplyAje: () => void;
  onIgnore: () => void;
  onClose: () => void;
}

export const AnomalyModal: React.FC<AnomalyModalProps> = ({
  anomaly,
  currentResolution,
  onApplyAje,
  onIgnore,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#002847]/65 p-4">
      <div className="animate-modal-pop w-full max-w-xl rounded-2xl border-2 border-[#EF476F] bg-white shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between bg-[#EF476F] px-5 py-4 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20">
              <AlertTriangle className="h-6 w-6 text-[#FFD166]" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#FFD166]">
                Temuan Audit Material #{anomaly.id} — {anomaly.clientName}
              </p>
              <h3 className="font-display text-lg font-bold">
                {anomaly.title}
              </h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-white/85 hover:bg-white/20 cursor-pointer"
            aria-label="Tutup"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="audit-scroll max-h-[65vh] space-y-3.5 overflow-y-auto p-5 text-sm text-slate-700">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#EF476F]/30 bg-[#EF476F]/10 p-3">
            <div>
              <p className="text-[11px] font-bold uppercase text-[#B91C1C]">
                Dokumen Sumber
              </p>
              <p className="font-semibold text-slate-900">
                {anomaly.artifactRef}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[11px] font-bold uppercase text-[#B91C1C]">
                Nilai Salah Saji
              </p>
              <p className="font-display text-base font-extrabold tabular-nums text-[#EF476F]">
                {anomaly.amountLabel}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <p className="text-xs font-bold uppercase tracking-wide text-[#004E89]">
              Bukti Audit (SA 500)
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-700">
              {anomaly.evidence}
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 p-3">
              <p className="text-[11px] font-bold uppercase text-[#FF6B35]">
                Asersi Terlanggar
              </p>
              <p className="mt-1 text-xs font-semibold text-slate-800">
                {anomaly.violatedAssertions}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-3">
              <p className="text-[11px] font-bold uppercase text-[#EF476F]">
                Dampak Laporan Keuangan
              </p>
              <p className="mt-1 text-xs font-semibold text-slate-800">
                {anomaly.misstatementImpact}
              </p>
            </div>
          </div>

          <div className="rounded-xl border-2 border-[#004E89]/25 bg-[#004E89]/5 p-3.5">
            <p className="text-xs font-bold uppercase tracking-wide text-[#004E89]">
              Usulan Jurnal Penyesuaian ({anomaly.ajeId})
            </p>
            <div className="mt-2 space-y-1 font-mono text-xs text-slate-800">
              <div className="flex justify-between">
                <span>(D) {anomaly.ajeDebitAccount}</span>
                <span className="font-bold tabular-nums">
                  {anomaly.amountLabel}
                </span>
              </div>
              <div className="flex justify-between pl-4 text-slate-600">
                <span>(K) {anomaly.ajeCreditAccount}</span>
                <span className="font-bold tabular-nums">
                  {anomaly.amountLabel}
                </span>
              </div>
            </div>
            <p className="mt-2 text-[11px] text-slate-600">
              {anomaly.ajeDescription}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-5 py-3.5">
          {currentResolution && (
            <span className="text-xs font-semibold text-slate-500">
              Status saat ini:{' '}
              {currentResolution === 'applied'
                ? 'AJE Diajukan'
                : 'Diabaikan (Dapat Diubah)'}
            </span>
          )}
          <div className="ml-auto flex flex-wrap gap-3">
            <button
              onClick={onIgnore}
              className="rounded-xl border-2 border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:border-[#EF476F] hover:text-[#EF476F] cursor-pointer"
            >
              Abaikan
            </button>
            <button
              onClick={onApplyAje}
              className="flex items-center gap-2 rounded-xl bg-[#004E89] px-5 py-2.5 text-sm font-bold text-white shadow-md hover:bg-[#003b69] cursor-pointer"
            >
              <ClipboardCheck className="h-4 w-4 text-[#06D6A0]" />
              Ajukan {anomaly.ajeId}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface EntitySpiModalProps {
  onClose: () => void;
}

export const EntitySpiModal: React.FC<EntitySpiModalProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#002847]/65 p-4">
      <div className="animate-modal-pop w-full max-w-2xl rounded-2xl border-2 border-[#004E89] bg-white shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between bg-[#004E89] px-5 py-4 text-white">
          <div className="flex items-center gap-3">
            <Building2 className="h-6 w-6 text-[#FFD166]" />
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#FFD166]">
                Kertas Kerja Bagian 1 & 3
              </p>
              <h3 className="font-display text-lg font-bold">
                Profil Entitas & Evaluasi SPI
              </h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-white/80 hover:bg-white/15 cursor-pointer"
            aria-label="Tutup"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="audit-scroll max-h-[70vh] space-y-4 overflow-y-auto p-5 text-sm text-slate-700">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <h4 className="font-display text-sm font-bold text-[#004E89]">
              1. {ENTITY_PROFILE.name} (Berdiri {ENTITY_PROFILE.founded})
            </h4>
            <p className="mt-1 text-xs text-slate-600">
              {ENTITY_PROFILE.industry}
            </p>
            <p className="mt-1 text-xs font-semibold text-slate-700">
              Sistem ERP: {ENTITY_PROFILE.erpSystem} | {ENTITY_PROFILE.period}
            </p>
            <div className="mt-3 grid gap-1.5 sm:grid-cols-2">
              {ENTITY_PROFILE.businessFunctions.map((fn) => (
                <div
                  key={fn}
                  className="rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 border border-slate-200"
                >
                  {fn}
                </div>
              ))}
            </div>
          </div>

          <div>
            <h4 className="mb-2 flex items-center gap-2 font-display text-sm font-bold text-[#EF476F]">
              <ShieldAlert className="h-4 w-4" />
              3. Evaluasi Kelemahan Pengendalian Internal (SPI)
            </h4>
            <div className="space-y-2.5">
              {SPI_WEAKNESSES.map((w) => (
                <div
                  key={w.code}
                  className="rounded-xl border border-[#EF476F]/30 bg-[#EF476F]/5 p-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display text-xs font-bold text-[#004E89]">
                      [{w.code}] {w.title}
                    </span>
                    <span className="rounded-md bg-[#EF476F] px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                      Risiko {w.severity}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-700">{w.description}</p>
                  <p className="mt-1 text-[11px] font-semibold text-[#B91C1C]">
                    Konsekuensi: {w.impact}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-200 bg-slate-50 px-5 py-3">
          <button
            onClick={onClose}
            className="rounded-xl bg-[#004E89] px-5 py-2 text-sm font-bold text-white hover:bg-[#003b69] cursor-pointer"
          >
            Kembali ke Ruang Audit
          </button>
        </div>
      </div>
    </div>
  );
};

interface ReconciliationOpinionModalProps {
  appliedAjes: AppliedAje[];
  resolvedAnomalies: Record<string, 'applied' | 'ignored'>;
  score: number;
  elapsedSeconds: number;
  chosenOpinion: AuditOpinionType | null;
  onChooseOpinion: (opinion: AuditOpinionType) => void;
  onReset: () => void;
  onClose?: () => void;
}

export const ReconciliationOpinionModal: React.FC<
  ReconciliationOpinionModalProps
> = ({
  appliedAjes,
  resolvedAnomalies,
  score,
  elapsedSeconds,
  chosenOpinion,
  onChooseOpinion,
  onReset,
  onClose,
}) => {
  const recon = computeReconciliation(appliedAjes);
  const verdict = chosenOpinion
    ? evaluateAuditOpinion(chosenOpinion, appliedAjes)
    : null;

  const finalScore = verdict
    ? Math.min(100, Math.max(0, score + verdict.opinionBonus))
    : score;

  const starCount =
    finalScore >= 90
      ? 5
      : finalScore >= 75
        ? 4
        : finalScore >= 55
          ? 3
          : finalScore >= 35
            ? 2
            : 1;

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#002847]/72 p-3 sm:p-5">
      <div className="animate-modal-pop flex max-h-[92vh] w-full max-w-4xl flex-col rounded-2xl border-2 border-[#FF6B35] bg-white shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between bg-[#004E89] px-5 py-4 text-white">
          <div className="flex items-center gap-3">
            <FileText className="h-6 w-6 text-[#FFD166]" />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#FFD166]">
                Fase 3 · Rekonsiliasi Laporan Keuangan, Rekomendasi & Opini Audit
              </p>
              <h2 className="font-display text-lg font-extrabold sm:text-xl">
                PT Nusantara Jaya Distribusi — Tahun Buku 2023
              </h2>
            </div>
          </div>
          {!verdict && onClose && (
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-white/80 hover:bg-white/15 cursor-pointer"
              aria-label="Tutup"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        <div className="audit-scroll flex-1 space-y-5 overflow-y-auto p-5 text-sm text-slate-800">
          {/* Final Scorecard Banner when Opinion Chosen */}
          {verdict && (
            <div
              className={`rounded-2xl border-2 p-5 ${
                verdict.isOpinionCorrect
                  ? 'border-[#06D6A0] bg-[#06D6A0]/12'
                  : 'border-[#FFD166] bg-[#FFD166]/18'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Award
                      className={`h-6 w-6 ${
                        verdict.isOpinionCorrect
                          ? 'text-[#059669]'
                          : 'text-[#D97706]'
                      }`}
                    />
                    <span className="font-display text-lg font-extrabold text-[#004E89]">
                      {verdict.isOpinionCorrect
                        ? 'Opini Audit Tepat! Penugasan Selesai!'
                        : 'Opini Kurang Tepat — Evaluasi Kembali Bukti Audit'}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                    <strong>Opini Seharusnya:</strong> {verdict.expectedLabel}.{' '}
                    {verdict.explanation}
                  </p>
                </div>

                <div className="flex items-center gap-5 rounded-xl bg-white px-5 py-3 shadow-sm border border-slate-200">
                  <div className="text-center">
                    <p className="text-[10px] font-bold uppercase text-slate-500">
                      Skor Akhir
                    </p>
                    <p className="font-display text-3xl font-extrabold tabular-nums text-[#004E89]">
                      {finalScore}
                      <span className="text-sm font-semibold text-slate-400">
                        /100
                      </span>
                    </p>
                  </div>
                  <div className="h-10 w-px bg-slate-200" />
                  <div>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          className={`h-5 w-5 ${
                            n <= starCount
                              ? 'fill-[#FFD166] text-[#F59E0B]'
                              : 'text-slate-300'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="mt-1 text-[11px] font-semibold tabular-nums text-slate-500">
                      Waktu: {formatTime(elapsedSeconds)}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Rekapitulasi AJE */}
          <div>
            <h3 className="mb-2 flex items-center gap-2 font-display text-sm font-bold text-[#004E89]">
              <BookOpen className="h-4 w-4 text-[#FF6B35]" />
              Rekapitulasi Ayat Jurnal Penyesuaian (AJE) di Buku Kerja ({appliedAjes.length}/3)
            </h3>
            {appliedAjes.length === 0 ? (
              <div className="rounded-xl border border-[#EF476F]/30 bg-[#EF476F]/10 p-3 text-xs font-semibold text-[#B91C1C]">
                Belum ada AJE yang diajukan. Seluruh salah saji material akan terbawa ke laporan keuangan!
              </div>
            ) : (
              <div className="grid gap-2.5 sm:grid-cols-3">
                {appliedAjes.map((aje) => (
                  <div
                    key={aje.id}
                    className="rounded-xl border border-[#004E89]/25 bg-slate-50 p-3 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display font-bold text-[#004E89]">
                        {aje.id}
                      </span>
                      <span className="font-bold tabular-nums text-[#059669]">
                        {formatIDR(aje.amount)}
                      </span>
                    </div>
                    <p className="mt-1 font-semibold text-slate-800">
                      {aje.clientName}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-600">
                      Dr {aje.debitAccount}
                    </p>
                    <p className="text-[11px] text-slate-600">
                      Cr {aje.creditAccount}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Tabel Rekonsiliasi Laporan Keuangan */}
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-[#004E89]">
                Tabel Rekonsiliasi Laporan Keuangan (Audited vs Unaudited)
              </h3>
              <span className="text-xs font-semibold tabular-nums text-slate-600">
                Net Impact Penjualan: {formatIDR(recon.salesAdj)} | Piutang Bruto:{' '}
                {formatIDR(recon.arAdj)}
              </span>
            </div>
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#004E89] text-white">
                  <tr>
                    <th className="px-3 py-2.5 font-semibold">Akun / Keterangan</th>
                    <th className="px-3 py-2.5 text-right font-semibold">
                      Sebelum Audit
                    </th>
                    <th className="px-3 py-2.5 text-right font-semibold">
                      Penyesuaian AJE
                    </th>
                    <th className="px-3 py-2.5 text-right font-semibold">
                      Setelah Audit
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {recon.rows.map((row) => (
                    <tr
                      key={row.label}
                      className={`${row.isBold ? 'bg-slate-50 font-bold' : ''} ${
                        row.isSeparator ? 'border-t-2 border-[#004E89]/30' : ''
                      }`}
                    >
                      <td className="px-3 py-2 text-slate-800">{row.label}</td>
                      <td className="px-3 py-2 text-right tabular-nums text-slate-600">
                        {formatIDR(row.before)}
                      </td>
                      <td
                        className={`px-3 py-2 text-right tabular-nums font-semibold ${
                          row.adjustment < 0
                            ? 'text-[#EF476F]'
                            : row.adjustment > 0
                              ? 'text-[#059669]'
                              : 'text-slate-400'
                        }`}
                      >
                        {row.adjustment === 0 ? '-' : formatIDR(row.adjustment)}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums text-[#004E89]">
                        {formatIDR(row.after)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 3 Rekomendasi Perbaikan SPI */}
          <div className="rounded-xl border border-[#004E89]/20 bg-[#E0F7FA]/45 p-4">
            <h3 className="mb-2 flex items-center gap-2 font-display text-sm font-bold text-[#004E89]">
              <ShieldCheck className="h-4 w-4 text-[#059669]" />
              Rekomendasi Perbaikan Pengendalian Internal (Management Letter)
            </h3>
            <div className="grid gap-2.5 sm:grid-cols-3">
              {SPI_RECOMMENDATIONS.map((rec) => (
                <div
                  key={rec.id}
                  className="rounded-lg bg-white p-2.5 border border-slate-200 text-xs"
                >
                  <p className="font-bold text-[#004E89]">{rec.title}</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                    {rec.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Pemilihan Opini Audit */}
          {!verdict ? (
            <div className="rounded-2xl border-2 border-[#FF6B35] bg-[#FF6B35]/8 p-4">
              <h3 className="font-display text-sm font-extrabold uppercase tracking-wide text-[#004E89]">
                Tetapkan Opini Audit Independen (KAP Indonesia & Rekan)
              </h3>
              <p className="mt-1 text-xs text-slate-600">
                Status temuan Anda:{' '}
                {ANOMALIES_DATA.map((a) => {
                  const st = resolvedAnomalies[a.id];
                  return `${a.ajeId}: ${st === 'applied' ? 'Diajukan' : 'Diabaikan'}`;
                }).join(' · ')}
              </p>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                <button
                  onClick={() => onChooseOpinion('UNQUALIFIED_ADJ')}
                  className="rounded-xl border-2 border-[#06D6A0] bg-white p-3.5 text-left transition hover:bg-[#06D6A0]/15 cursor-pointer"
                >
                  <p className="font-display text-xs font-extrabold text-[#059669]">
                    WAJAR TANPA PENGECUALIAN DENGAN PENYESUAIAN
                  </p>
                  <p className="mt-1 text-[11px] text-slate-600">
                    Semua AJE material telah dibukukan dengan wajar.
                  </p>
                </button>
                <button
                  onClick={() => onChooseOpinion('QUALIFIED')}
                  className="rounded-xl border-2 border-[#FFD166] bg-white p-3.5 text-left transition hover:bg-[#FFD166]/20 cursor-pointer"
                >
                  <p className="font-display text-xs font-extrabold text-[#B45309]">
                    WAJAR DENGAN PENGECUALIAN
                  </p>
                  <p className="mt-1 text-[11px] text-slate-600">
                    Terdapat salah saji material tidak pervasif yang tidak disesuaikan.
                  </p>
                </button>
                <button
                  onClick={() => onChooseOpinion('ADVERSE')}
                  className="rounded-xl border-2 border-[#EF476F] bg-white p-3.5 text-left transition hover:bg-[#EF476F]/12 cursor-pointer"
                >
                  <p className="font-display text-xs font-extrabold text-[#EF476F]">
                    TIDAK WAJAR (ADVERSE)
                  </p>
                  <p className="mt-1 text-[11px] text-slate-600">
                    Penjualan fiktif material Rp1,2 M & pervasif diabaikan.
                  </p>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
              <button
                onClick={onReset}
                className="flex items-center gap-2 rounded-xl bg-[#FF6B35] px-6 py-3 text-sm font-bold text-white shadow-md hover:brightness-95 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                Main Ulang Audit Quest
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
