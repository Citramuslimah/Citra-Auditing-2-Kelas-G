import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Building2,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Compass,
  Download,
  FileSpreadsheet,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { soundEngine } from './audio/soundEngine';
import {
  AnomalyModal,
  AssertionModal,
  EntitySpiModal,
  ReconciliationOpinionModal,
} from './components/AuditModals';
import {
  ANOMALIES_DATA,
  ASSERTIONS_DATA,
  CAMERA_PRESETS,
  formatIDR,
  type AnomalyItem,
  type AppliedAje,
  type AssertionItem,
  type AuditOpinionType,
  type CameraZoneId,
} from './data/auditData';
import { AuditWorld } from './scene/AuditWorld';

type GamePhase = 'title' | 'phase1' | 'phase2' | 'phase3' | 'complete';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const worldRef = useRef<AuditWorld | null>(null);

  const [loadingProgress, setLoadingProgress] = useState(25);
  const [sceneReady, setSceneReady] = useState(false);

  const [phase, setPhase] = useState<GamePhase>('title');
  const [completedAssertions, setCompletedAssertions] = useState<string[]>([]);
  const [resolvedAnomalies, setResolvedAnomalies] = useState<
    Record<string, 'applied' | 'ignored'>
  >({});
  const [appliedAjes, setAppliedAjes] = useState<AppliedAje[]>([]);
  const [score, setScore] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [muted, setMuted] = useState(false);

  const [activeZone, setActiveZone] = useState<CameraZoneId>('overview');
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [checklistCollapsed, setChecklistCollapsed] = useState(false);

  const [activeAssertion, setActiveAssertion] = useState<AssertionItem | null>(
    null,
  );
  const [activeAnomaly, setActiveAnomaly] = useState<AnomalyItem | null>(null);
  const [showEntitySpi, setShowEntitySpi] = useState(false);
  const [showReconciliation, setShowReconciliation] = useState(false);
  const [chosenOpinion, setChosenOpinion] = useState<AuditOpinionType | null>(
    null,
  );
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Refs so Three.js raycast callback always reads latest phase without remounting WebGL
  const phaseRef = useRef<GamePhase>(phase);
  phaseRef.current = phase;

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = window.setTimeout(() => setToastMsg(null), 3200);
    return () => clearTimeout(t);
  }, [toastMsg]);

  const handleSelectInteractable = useCallback(
    (id: string) => {
      if (phaseRef.current === 'title') return;
      soundEngine.playClick();

      if (id.startsWith('anomaly_')) {
        const anomKey = id.replace('anomaly_', '') as 'A' | 'B' | 'C';
        if (phaseRef.current === 'phase1') {
          showToast(
            'Selesaikan 7 Asersi Arens terlebih dahulu sebelum menginvestigasi anomali!',
          );
          return;
        }
        const found = ANOMALIES_DATA.find((a) => a.id === anomKey);
        if (found) {
          setActiveAssertion(null);
          setActiveAnomaly(found);
          worldRef.current?.focusCamera(found.focusTarget, 1.55);
        }
        return;
      }

      const assertion = ASSERTIONS_DATA.find((a) => a.id === id);
      if (assertion) {
        setActiveAnomaly(null);
        setActiveAssertion(assertion);
        worldRef.current?.focusCamera(assertion.focusTarget, 1.6);
      }
    },
    [showToast],
  );

  // Initialize Three.js World once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    setLoadingProgress(65);
    const world = new AuditWorld(container, {
      onSelectInteractable: handleSelectInteractable,
      onReady: () => {
        setLoadingProgress(100);
        window.setTimeout(() => setSceneReady(true), 260);
      },
    });
    worldRef.current = world;

    return () => {
      world.dispose();
      worldRef.current = null;
    };
  }, [handleSelectInteractable]);

  // Sync progress state into Three.js scene rings & tooltips
  useEffect(() => {
    worldRef.current?.updateProgressState({
      phase,
      completedAssertions: new Set(completedAssertions),
      resolvedAnomalies,
    });
  }, [phase, completedAssertions, resolvedAnomalies]);

  // Game timer while playing
  useEffect(() => {
    if (phase === 'title' || phase === 'complete') return;
    const id = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [phase]);

  // Keyboard shortcuts (Enter/Space on Title, H to toggle bottom dock)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (phase === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        startGame();
      } else if (phase !== 'title' && (e.key === 'h' || e.key === 'H')) {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const startGame = () => {
    soundEngine.playSuccess();
    setPhase('phase1');
    worldRef.current?.setIdleMode(false);
    worldRef.current?.focusCamera([0, 0.5, 0], 0.95);
    showToast('Fase 1 Dimulai: Periksa & verifikasi 7 Asersi Arens di scene 3D.');
  };

  const resetGame = () => {
    soundEngine.playClick();
    setPhase('phase1');
    setCompletedAssertions([]);
    setResolvedAnomalies({});
    setAppliedAjes([]);
    setScore(0);
    setElapsedSeconds(0);
    setActiveAssertion(null);
    setActiveAnomaly(null);
    setShowReconciliation(false);
    setChosenOpinion(null);
    setActiveZone('overview');
    worldRef.current?.focusCamera([0, 0.5, 0], 0.95);
    showToast('Audit di-reset. Silakan mulai pengujian 7 Asersi Arens.');
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  const handleConfirmAssertion = () => {
    if (!activeAssertion) return;
    const id = activeAssertion.id;
    const already = completedAssertions.includes(id);

    if (!already) {
      soundEngine.playSuccess();
      const nextList = [...completedAssertions, id];
      setCompletedAssertions(nextList);
      setScore((prev) => prev + 10);

      if (nextList.length === ASSERTIONS_DATA.length) {
        setPhase('phase2');
        soundEngine.playAlert();
        worldRef.current?.spawnConfettiAt([0, 1, 0]);
        showToast(
          '7 Asersi Lengkap! Fase 2 Terbuka: Selidiki 3 Anomali (Truk Merah, BOL Unbilled, Credit Override)!',
        );
      } else {
        showToast(
          `Asersi ${activeAssertion.name} terverifikasi (${nextList.length}/7).`,
        );
      }
    }
    setActiveAssertion(null);
  };

  const handleResolveAnomaly = (decision: 'applied' | 'ignored') => {
    if (!activeAnomaly) return;
    const anom = activeAnomaly;
    const prevDecision = resolvedAnomalies[anom.id];

    const nextResolutions = { ...resolvedAnomalies, [anom.id]: decision };
    setResolvedAnomalies(nextResolutions);

    let nextAjes = appliedAjes.filter((a) => a.anomalyId !== anom.id);
    if (decision === 'applied') {
      nextAjes = [
        ...nextAjes,
        {
          id: anom.ajeId,
          anomalyId: anom.id,
          clientName: anom.clientName,
          debitAccount: anom.ajeDebitAccount,
          creditAccount: anom.ajeCreditAccount,
          amount: anom.amount,
          salesDelta: anom.salesDelta,
          arDelta: anom.arDelta,
          description: anom.ajeDescription,
        },
      ];
      soundEngine.playSuccess();
      worldRef.current?.spawnConfettiAt(anom.focusTarget);
      if (prevDecision !== 'applied') {
        setScore((s) => s + (prevDecision === 'ignored' ? 10 : 5));
      }
      showToast(`${anom.ajeId} (${anom.clientName}) dicatat ke Buku Kerja!`);
    } else {
      soundEngine.playError();
      if (prevDecision !== 'ignored') {
        setScore((s) => Math.max(0, s - (prevDecision === 'applied' ? 10 : 5)));
      }
      showToast(`Anomali ${anom.id} diabaikan. Perhatikan dampaknya pada opini audit!`);
    }
    setAppliedAjes(nextAjes);
    setActiveAnomaly(null);

    if (Object.keys(nextResolutions).length === ANOMALIES_DATA.length) {
      setPhase('phase3');
      window.setTimeout(() => setShowReconciliation(true), 450);
    }
  };

  const handleChooseOpinion = (opinion: AuditOpinionType) => {
    soundEngine.playVictory();
    setChosenOpinion(opinion);
    setPhase('complete');
    worldRef.current?.spawnConfettiAt([0, 2, 0]);
  };

  const selectZone = (zoneId: CameraZoneId) => {
    soundEngine.playClick();
    setActiveZone(zoneId);
    const preset = CAMERA_PRESETS.find((p) => p.id === zoneId);
    if (preset) {
      worldRef.current?.focusCamera(preset.target, preset.zoom);
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const progressPct = useMemo(() => {
    const aCount = completedAssertions.length;
    const anomCount = Object.keys(resolvedAnomalies).length;
    return Math.round(((aCount + anomCount) / 10) * 100);
  }, [completedAssertions, resolvedAnomalies]);

  return (
    <div className="relative h-screen w-screen overflow-hidden">
      {/* Isolated WebGL + CSS2DRenderer Mount */}
      <div ref={mountRef} className="fixed inset-0 z-0" />

      {/* Loading Screen */}
      {!sceneReady && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#E0F7FA] text-[#004E89]">
          <div className="w-72 rounded-2xl border-2 border-[#004E89] bg-white p-6 text-center shadow-xl">
            <p className="font-display text-base font-extrabold">
              Menyiapkan Ruang Audit...
            </p>
            <p className="mt-1 text-xs text-slate-500">
              PT Nusantara Jaya Distribusi (3D Isometric)
            </p>
            <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-[#FF6B35] transition-all duration-300"
                style={{ width: `${loadingProgress}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* TITLE SCREEN OVER LIVE 3D WORLD */}
      {sceneReady && phase === 'title' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#002847]/35 p-4">
          <div className="animate-modal-pop max-w-xl rounded-3xl border-2 border-[#FF6B35] bg-white/96 p-7 text-center shadow-2xl">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#004E89] shadow-md">
              <svg
                viewBox="0 0 36 36"
                className="h-8 w-8"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M18 3L6 8v9c0 7.5 5.1 14.3 12 16 6.9-1.7 12-8.5 12-16V8L18 3z"
                  stroke="#FFD166"
                  strokeWidth="2.4"
                  fill="#003661"
                />
                <circle cx="17" cy="16" r="5" stroke="#06D6A0" strokeWidth="2.4" />
                <path
                  d="M21 20l4.5 4.5"
                  stroke="#FF6B35"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            <p className="font-display text-xs font-extrabold uppercase tracking-[0.2em] text-[#FF6B35]">
              Simulasi Audit Siklus Penjualan (CHIPS)
            </p>
            <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-[#004E89] sm:text-4xl">
              AUDIT QUEST
            </h1>
            <p className="mt-1 font-display text-sm font-bold text-slate-700">
              PT Nusantara Jaya Distribusi (Tahun Buku 2023)
            </p>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Jadilah Auditor Internal — uji <strong>7 Asersi Arens</strong>, temukan{' '}
              <strong>3 Anomali Material</strong>, susun AJE & rekonsiliasi, lalu
              selamatkan Opini Audit!
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                onClick={startGame}
                className="rounded-2xl bg-[#FF6B35] px-7 py-3.5 font-display text-sm font-extrabold text-white shadow-lg transition hover:brightness-95 cursor-pointer"
              >
                Mulai Pemeriksaan Audit
              </button>
              <button
                onClick={() => setShowEntitySpi(true)}
                className="flex items-center gap-2 rounded-2xl border-2 border-[#004E89] bg-white px-5 py-3.5 font-display text-xs font-bold text-[#004E89] hover:bg-slate-50 cursor-pointer"
              >
                <Building2 className="h-4 w-4" />
                Profil & SPI NJD
              </button>
              <a
                href="/audit-quest.html"
                download="AuditQuest_PT_NJD.html"
                className="flex items-center gap-1.5 rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <Download className="h-4 w-4 text-[#004E89]" />
                HTML Tunggal
              </a>
            </div>

            <p className="mt-5 text-[11px] font-medium text-slate-500">
              Klik Objek 3D untuk Memeriksa · Drag Putar Kamera · Scroll Zoom · Tekan Enter Mulai
            </p>
          </div>
        </div>
      )}

      {/* IN-GAME HUD OVERLAY (pointer-events: none wrapper, no backdrop-filter) */}
      {sceneReady && phase !== 'title' && (
        <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4">
          {/* Top Row: Left Mission Checklist + Right Status Bar */}
          <div className="flex items-start justify-between gap-3">
            {/* Compact Top-Left Checklist */}
            <div className="pointer-events-auto w-64 sm:w-72 rounded-2xl border-2 border-[#FF6B35] bg-white/95 shadow-lg overflow-hidden">
              <div className="flex items-center justify-between bg-[#004E89] px-3.5 py-2.5 text-white">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#FFD166]">
                    {phase === 'phase1'
                      ? 'Fase 1: 7 Asersi Arens'
                      : phase === 'phase2'
                        ? 'Fase 2: 3 Anomali Material'
                        : 'Fase 3: Rekonsiliasi & Opini'}
                  </p>
                  <p className="truncate font-display text-xs font-bold">
                    Progres Audit: <span className="tabular-nums">{progressPct}%</span>
                  </p>
                </div>
                <button
                  onClick={() => setChecklistCollapsed((v) => !v)}
                  className="rounded-lg p-1 hover:bg-white/15 cursor-pointer"
                  aria-label="Toggle Checklist"
                >
                  {checklistCollapsed ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronUp className="h-4 w-4" />
                  )}
                </button>
              </div>

              <div className="h-1.5 w-full bg-slate-200">
                <div
                  className="h-full bg-[#06D6A0] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>

              {!checklistCollapsed && (
                <div className="audit-scroll max-h-60 space-y-1 overflow-y-auto p-2.5 text-xs">
                  {phase === 'phase1' ? (
                    ASSERTIONS_DATA.map((a) => {
                      const done = completedAssertions.includes(a.id);
                      return (
                        <button
                          key={a.id}
                          onClick={() => {
                            soundEngine.playClick();
                            worldRef.current?.focusCamera(a.focusTarget, 1.65);
                          }}
                          className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition cursor-pointer ${
                            done
                              ? 'bg-[#06D6A0]/15 text-[#064E3B]'
                              : 'hover:bg-slate-100 text-slate-700'
                          }`}
                        >
                          {done ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669]" />
                          ) : (
                            <Circle className="h-4 w-4 shrink-0 text-[#FF6B35]" />
                          )}
                          <span className="flex-1 truncate font-semibold">
                            {a.order}. {a.name}
                          </span>
                          <Compass className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        </button>
                      );
                    })
                  ) : (
                    ANOMALIES_DATA.map((anom) => {
                      const st = resolvedAnomalies[anom.id];
                      return (
                        <button
                          key={anom.id}
                          onClick={() => {
                            soundEngine.playClick();
                            worldRef.current?.focusCamera(anom.focusTarget, 1.55);
                          }}
                          className={`flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left transition cursor-pointer ${
                            st === 'applied'
                              ? 'bg-[#06D6A0]/15 text-[#064E3B]'
                              : st === 'ignored'
                                ? 'bg-[#FFD166]/25 text-[#92400E]'
                                : 'bg-[#EF476F]/10 text-[#9F1239] hover:bg-[#EF476F]/20'
                          }`}
                        >
                          {st === 'applied' ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669]" />
                          ) : (
                            <AlertTriangle className="h-4 w-4 shrink-0 text-[#EF476F]" />
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-bold">
                              {anom.id}. {anom.clientName}
                            </p>
                            <p className="truncate text-[10px] opacity-80">
                              {st === 'applied'
                                ? `${anom.ajeId} Dicatat`
                                : st === 'ignored'
                                  ? 'Diabaikan'
                                  : `Klik target · ${anom.amountLabel}`}
                            </p>
                          </div>
                          <Compass className="h-3.5 w-3.5 shrink-0 opacity-60" />
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            {/* Top-Right Compact Score, Timer & Controls */}
            <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-2">
              <div className="flex items-center gap-3 rounded-2xl border-2 border-[#004E89] bg-white/95 px-3.5 py-2 shadow-md">
                <div>
                  <p className="text-[10px] font-bold uppercase text-slate-400">
                    Skor
                  </p>
                  <p className="font-display text-sm font-extrabold tabular-nums text-[#004E89]">
                    {score}
                  </p>
                </div>
                <div className="h-6 w-px bg-slate-200" />
                <div>
                  <p className="text-[10px] font-bold uppercase text-slate-400">
                    Waktu
                  </p>
                  <p className="font-display text-sm font-extrabold tabular-nums text-slate-700">
                    {formatTimer(elapsedSeconds)}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setShowEntitySpi(true)}
                className="flex items-center gap-1.5 rounded-2xl border-2 border-[#004E89] bg-white/95 px-3 py-2.5 text-xs font-bold text-[#004E89] shadow-md hover:bg-slate-50 cursor-pointer"
                title="Profil & Evaluasi SPI"
              >
                <Building2 className="h-4 w-4 text-[#FF6B35]" />
                <span className="hidden sm:inline">Profil & SPI</span>
              </button>

              <button
                onClick={toggleMute}
                className="rounded-2xl border-2 border-[#004E89] bg-white/95 p-2.5 text-[#004E89] shadow-md hover:bg-slate-50 cursor-pointer"
                aria-label={muted ? 'Aktifkan Suara' : 'Matikan Suara'}
              >
                {muted ? (
                  <VolumeX className="h-4 w-4 text-[#EF476F]" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>

              <button
                onClick={resetGame}
                className="flex items-center gap-1.5 rounded-2xl border-2 border-[#FF6B35] bg-white/95 px-3 py-2.5 text-xs font-bold text-[#FF6B35] shadow-md hover:bg-[#FF6B35] hover:text-white cursor-pointer"
                title="Reset Permainan"
              >
                <RotateCcw className="h-4 w-4" />
                <span className="hidden sm:inline">Reset</span>
              </button>
            </div>
          </div>

          {/* Center-Top Subtle Notification Toast */}
          {toastMsg && (
            <div className="pointer-events-none fixed left-1/2 top-20 z-30 -translate-x-1/2">
              <div className="animate-modal-pop rounded-xl border border-[#FFD166] bg-[#004E89] px-4 py-2 text-xs font-semibold text-white shadow-lg">
                {toastMsg}
              </div>
            </div>
          )}

          {/* Bottom-Center Collapsible Audit Dock: Camera Zones + Buku Kerja Auditor */}
          <div className="pointer-events-auto mx-auto flex flex-col items-center">
            <button
              onClick={() => setDockCollapsed((c) => !c)}
              className="flex items-center gap-1.5 rounded-t-xl border-x-2 border-t-2 border-[#004E89] bg-[#004E89] px-4 py-1 text-[11px] font-bold text-white shadow cursor-pointer"
            >
              {dockCollapsed ? (
                <>
                  <ChevronUp className="h-3.5 w-3.5 text-[#FFD166]" />
                  Tampilkan Panel & Buku Kerja (H)
                </>
              ) : (
                <>
                  <ChevronDown className="h-3.5 w-3.5 text-[#FFD166]" />
                  Sembunyikan Panel (H)
                </>
              )}
            </button>

            {!dockCollapsed && (
              <div className="w-[min(900px,94vw)] rounded-2xl border-2 border-[#004E89] bg-white/96 p-3 shadow-xl">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {/* Camera Presets */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="mr-1 flex items-center gap-1 text-[11px] font-bold text-[#004E89]">
                      <Camera className="h-3.5 w-3.5 text-[#FF6B35]" />
                      Zona:
                    </span>
                    {CAMERA_PRESETS.map((z) => (
                      <button
                        key={z.id}
                        onClick={() => selectZone(z.id)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                          activeZone === z.id
                            ? 'bg-[#FF6B35] text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {z.label}
                      </button>
                    ))}
                  </div>

                  {/* Phase 3 Launch Button */}
                  {(phase === 'phase3' || phase === 'complete') && (
                    <button
                      onClick={() => setShowReconciliation(true)}
                      className="flex items-center gap-1.5 rounded-xl bg-[#06D6A0] px-3.5 py-1.5 text-xs font-extrabold text-[#053328] shadow-sm hover:brightness-95 cursor-pointer"
                    >
                      <FileSpreadsheet className="h-4 w-4" />
                      Rekonsiliasi & Opini Audit
                    </button>
                  )}
                </div>

                {/* Buku Kerja Auditor Bar */}
                <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-slate-200 pt-2 text-xs">
                  <span className="flex items-center gap-1.5 font-display text-[11px] font-bold text-[#004E89]">
                    <BookOpen className="h-3.5 w-3.5 text-[#FF6B35]" />
                    Buku Kerja Auditor:
                  </span>
                  {appliedAjes.length === 0 ? (
                    <span className="text-[11px] text-slate-500">
                      {phase === 'phase1'
                        ? 'Selesaikan 7 Asersi Arens untuk membuka investigasi AJE.'
                        : 'Klik 3 target Anomali untuk mencatat AJE penyesuaian.'}
                    </span>
                  ) : (
                    appliedAjes.map((aje) => (
                      <span
                        key={aje.id}
                        className="rounded-lg border border-[#06D6A0] bg-[#06D6A0]/15 px-2.5 py-0.5 text-[11px] font-bold tabular-nums text-[#065F46]"
                      >
                        {aje.id}: {formatIDR(aje.salesDelta)} Penjualan
                      </span>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODALS */}
      {activeAssertion && (
        <AssertionModal
          assertion={activeAssertion}
          alreadyDone={completedAssertions.includes(activeAssertion.id)}
          onConfirm={handleConfirmAssertion}
          onClose={() => setActiveAssertion(null)}
        />
      )}

      {activeAnomaly && (
        <AnomalyModal
          anomaly={activeAnomaly}
          currentResolution={resolvedAnomalies[activeAnomaly.id]}
          onApplyAje={() => handleResolveAnomaly('applied')}
          onIgnore={() => handleResolveAnomaly('ignored')}
          onClose={() => setActiveAnomaly(null)}
        />
      )}

      {showEntitySpi && (
        <EntitySpiModal onClose={() => setShowEntitySpi(false)} />
      )}

      {showReconciliation && (
        <ReconciliationOpinionModal
          appliedAjes={appliedAjes}
          resolvedAnomalies={resolvedAnomalies}
          score={score}
          elapsedSeconds={elapsedSeconds}
          chosenOpinion={chosenOpinion}
          onChooseOpinion={handleChooseOpinion}
          onReset={resetGame}
          onClose={
            chosenOpinion ? undefined : () => setShowReconciliation(false)
          }
        />
      )}
    </div>
  );
}
