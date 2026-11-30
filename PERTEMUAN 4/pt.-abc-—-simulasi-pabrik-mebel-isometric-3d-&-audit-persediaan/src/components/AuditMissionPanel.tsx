import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  FileCheck2,
  RotateCcw,
  Trophy,
} from 'lucide-react';
import { AUDIT_CASES } from '../data/factoryData';
import { AuditResultRecord, GameScreen } from '../types/factory';

interface AuditMissionPanelProps {
  currentCaseIndex: number;
  results: AuditResultRecord[];
  score: number;
  onSubmitAnswer: (choiceId: string) => void;
  onNextCase: () => void;
  onFocusCaseZone: () => void;
}

export const AuditMissionPanel: React.FC<AuditMissionPanelProps> = ({
  currentCaseIndex,
  results,
  score,
  onSubmitAnswer,
  onNextCase,
  onFocusCaseZone,
}) => {
  const [minimized, setMinimized] = useState(false);
  const currentCase = AUDIT_CASES[currentCaseIndex];
  if (!currentCase) return null;

  const existingResult = results.find((r) => r.caseId === currentCase.id);
  const selectedChoice = existingResult
    ? currentCase.choices.find((c) => c.id === existingResult.selectedChoiceId)
    : undefined;

  return (
    <div className="fixed top-16 left-4 z-10 w-[min(410px,92vw)] max-h-[calc(100vh-195px)] flex flex-col rounded-xl bg-[#FAF8F4]/96 border border-[#14181F]/15 shadow-xl text-[#14181F] pointer-events-auto">
      {/* Compact Header Bar */}
      <div className="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-[#14181F]/10 bg-[#F2EFE7] rounded-t-xl shrink-0">
        <div className="flex items-center gap-2 text-xs font-mono-num">
          <span className="font-bold text-[#0F766E]">KASUS {currentCase.caseNumber}/{AUDIT_CASES.length}</span>
          <span className="text-[#94A3B8]" aria-hidden="true">·</span>
          <span className="text-[#475569]">{currentCase.auditType}</span>
          <span className="text-[#94A3B8]" aria-hidden="true">·</span>
          <span className="font-semibold text-[#14181F]">Skor {score}</span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onFocusCaseZone}
            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white border border-[#14181F]/15 hover:bg-[#F8FAFC] text-[11px] font-medium text-[#14181F] cursor-pointer whitespace-nowrap"
            title="Arahkan Kamera ke Zona Kasus"
          >
            <Eye className="w-3 h-3 text-[#C86D3B]" />
            <span>Fokus 3D</span>
          </button>
          <button
            type="button"
            onClick={() => setMinimized((v) => !v)}
            className="p-1 rounded hover:bg-[#14181F]/10 text-[#475569] cursor-pointer"
            aria-label={minimized ? 'Perluas Panel Audit' : 'Perkecil Panel Audit'}
          >
            {minimized ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {!minimized && (
        <div className="p-4 overflow-y-auto custom-scroll space-y-3">
          <div>
            <h2 className="font-display text-base font-bold text-[#14181F] leading-snug">
              {currentCase.title}
            </h2>
            <p className="text-xs text-[#334155] mt-1 leading-relaxed">{currentCase.scenario}</p>
          </div>

          {/* 3D Observation Clue */}
          <div className="p-2.5 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] text-xs text-[#1E3A8A]">
            <span className="font-semibold">Observasi 3D: </span>
            <span>{currentCase.visualClue3D}</span>
          </div>

          {/* Source Document Comparison Table */}
          <div className="rounded-lg border border-[#14181F]/15 bg-white overflow-hidden">
            <div className="px-3 py-2 bg-[#14181F] text-[#FAF8F4] flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold truncate">
                <FileCheck2 className="w-3.5 h-3.5 text-[#C86D3B] shrink-0" />
                <span className="truncate">{currentCase.documentTitle}</span>
              </div>
              <span className="text-[10px] font-mono-num text-[#94A3B8] shrink-0">{currentCase.documentCode}</span>
            </div>

            <div className="divide-y divide-[#14181F]/10">
              {currentCase.rows.map((row, idx) => (
                <div
                  key={idx}
                  className={`px-3 py-2 text-xs ${row.highlightMismatch ? 'bg-[#FEF2F2]' : ''}`}
                >
                  <div className="font-medium text-[#475569] mb-0.5">{row.label}</div>
                  <div className="grid grid-cols-2 gap-2 font-mono-num text-[11px]">
                    <div className="text-[#14181F]">
                      <span className="text-[#64748B]">Dok: </span>
                      {row.docValue}
                    </div>
                    <div className={row.highlightMismatch ? 'text-[#B91C1C] font-semibold' : 'text-[#0F766E]'}>
                      <span className="text-[#64748B] font-normal">Fakta: </span>
                      {row.physicalOrRefValue}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Audit Question & Choices */}
          <div>
            <p className="text-xs font-semibold text-[#14181F] mb-2">{currentCase.question}</p>
            <div className="space-y-1.5">
              {currentCase.choices.map((choice) => {
                const isSelected = existingResult?.selectedChoiceId === choice.id;
                let btnStyle =
                  'bg-white border-[#14181F]/15 hover:border-[#C86D3B] hover:bg-[#FFFBF7] text-[#14181F]';
                if (existingResult) {
                  if (choice.isCorrect) {
                    btnStyle = 'bg-[#ECFDF5] border-[#059669] text-[#065F46]';
                  } else if (isSelected && !choice.isCorrect) {
                    btnStyle = 'bg-[#FEF2F2] border-[#DC2626] text-[#991B1B]';
                  } else {
                    btnStyle = 'bg-[#F8FAFC] border-[#E2E8F0] text-[#64748B] opacity-75';
                  }
                }

                return (
                  <button
                    key={choice.id}
                    type="button"
                    disabled={Boolean(existingResult)}
                    onClick={() => onSubmitAnswer(choice.id)}
                    className={`w-full text-left px-3 py-2 rounded-lg border text-xs leading-snug transition-colors ${
                      existingResult ? 'cursor-default' : 'cursor-pointer'
                    } ${btnStyle}`}
                  >
                    {choice.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Instant Feedback + Next Case */}
          {existingResult && selectedChoice && (
            <div
              className={`p-3 rounded-lg border text-xs ${
                existingResult.isCorrect
                  ? 'bg-[#ECFDF5] border-[#10B981] text-[#065F46]'
                  : 'bg-[#FEF2F2] border-[#EF4444] text-[#991B1B]'
              }`}
            >
              <div className="flex items-center gap-1.5 font-bold mb-1">
                {existingResult.isCorrect ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Verifikasi Tepat (+{existingResult.pointsEarned} poin)</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>Evaluasi Audit Perlu Koreksi (+0 poin)</span>
                  </>
                )}
              </div>
              <p className="leading-relaxed mb-2.5">{selectedChoice.explanation}</p>
              <button
                type="button"
                onClick={onNextCase}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#14181F] hover:bg-[#272E3B] text-white font-semibold text-xs transition-colors cursor-pointer"
              >
                <span>
                  {currentCaseIndex < AUDIT_CASES.length - 1
                    ? 'Lanjut ke Kasus Berikutnya'
                    : 'Lihat Laporan Hasil Audit'}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

interface GameModalProps {
  screen: GameScreen;
  score: number;
  results: AuditResultRecord[];
  onResume: () => void;
  onRestartAudit: () => void;
  onBackToTitle: () => void;
}

export const GameModal: React.FC<GameModalProps> = ({
  screen,
  score,
  results,
  onResume,
  onRestartAudit,
  onBackToTitle,
}) => {
  if (screen !== 'paused' && screen !== 'victory') return null;

  const maxScore = AUDIT_CASES.reduce((acc, c) => acc + c.points, 0);
  const correctCount = results.filter((r) => r.isCorrect).length;
  const accuracy = AUDIT_CASES.length > 0 ? Math.round((correctCount / AUDIT_CASES.length) * 100) : 0;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#14181F]/75 p-4">
      <div className="w-full max-w-xl rounded-2xl bg-[#FAF8F4] border border-[#14181F]/15 shadow-2xl text-[#14181F] overflow-hidden">
        <div className="px-6 py-5 bg-[#14181F] text-[#FAF8F4] flex items-center justify-between">
          <div>
            <div className="text-xs font-mono-num text-[#94A3B8]">
              PT. ABC · Kertas Kerja Pemeriksaan Persediaan
            </div>
            <h2 className="font-display text-2xl font-bold mt-0.5">
              {screen === 'victory' ? 'Laporan Hasil Audit Selesai' : 'Simulasi Dijeda'}
            </h2>
          </div>
          {screen === 'victory' && <Trophy className="w-8 h-8 text-[#F59E0B]" />}
        </div>

        <div className="p-6 space-y-5">
          {screen === 'victory' ? (
            <>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 rounded-xl bg-white border border-[#14181F]/10">
                  <div className="text-[11px] text-[#64748B]">Total Skor Audit</div>
                  <div className="font-mono-num text-2xl font-bold text-[#0F766E] mt-0.5">
                    {score}/{maxScore}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-white border border-[#14181F]/10">
                  <div className="text-[11px] text-[#64748B]">Kasus Tepat</div>
                  <div className="font-mono-num text-2xl font-bold text-[#14181F] mt-0.5">
                    {correctCount}/{AUDIT_CASES.length}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-white border border-[#14181F]/10">
                  <div className="text-[11px] text-[#64748B]">Akurasi Opini</div>
                  <div className="font-mono-num text-2xl font-bold text-[#C86D3B] mt-0.5">
                    {accuracy}%
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[#14181F]/10 bg-white divide-y divide-[#14181F]/10 max-h-56 overflow-y-auto custom-scroll">
                {results.map((r) => (
                  <div key={r.caseId} className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      {r.isCorrect ? (
                        <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-[#DC2626] shrink-0" />
                      )}
                      <span className="truncate font-medium text-[#14181F]">
                        {r.caseNumber}. {r.title}
                      </span>
                    </div>
                    <span className="font-mono-num font-semibold text-[#475569] shrink-0">
                      +{r.pointsEarned}
                    </span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="text-sm text-[#475569] leading-relaxed">
              Simulasi pabrik PT. ABC sedang dijeda. Anda dapat melanjutkan inspeksi zona 3D, mengulang Misi Audit dari awal, atau kembali ke layar utama.
            </p>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onBackToTitle}
              className="px-4 py-2.5 rounded-lg border border-[#14181F]/15 hover:bg-[#14181F]/5 text-xs font-semibold text-[#334155] cursor-pointer"
            >
              Layar Utama
            </button>
            <button
              type="button"
              onClick={onRestartAudit}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#0F766E] hover:bg-[#0D9488] text-white text-xs font-semibold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Ulangi Misi Audit</span>
            </button>
            {screen === 'paused' && (
              <button
                type="button"
                onClick={onResume}
                className="px-5 py-2.5 rounded-lg bg-[#C86D3B] hover:bg-[#D97A47] text-white text-xs font-semibold cursor-pointer"
              >
                Lanjutkan
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
