/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { AuditMissionPanel, GameModal } from './components/AuditMissionPanel';
import { BottomDock } from './components/BottomDock';
import { TitleOverlay } from './components/TitleOverlay';
import { ZoneInspectorCard } from './components/ZoneInspectorCard';
import { AUDIT_CASES, COMPANY_PROFILE, ZONES } from './data/factoryData';
import { FactorySceneEngine } from './three/FactoryScene';
import { AuditResultRecord, FlowStageId, GameScreen, InteractionMode, ZoneId } from './types/factory';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<FactorySceneEngine | null>(null);

  const [screen, setScreen] = useState<GameScreen>('title');
  const [mode, setMode] = useState<InteractionMode>('audit');
  const [activeZone, setActiveZone] = useState<ZoneId>('overview');
  const [hoveredZone, setHoveredZone] = useState<Exclude<ZoneId, 'overview'> | null>(null);
  const [activeFlow, setActiveFlow] = useState<FlowStageId>('all');
  const [simSpeed, setSimSpeed] = useState<number>(1);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [muted, setMuted] = useState<boolean>(false);
  const [webglLost, setWebglLost] = useState<boolean>(false);

  // Audit mission state
  const [currentCaseIndex, setCurrentCaseIndex] = useState<number>(0);
  const [results, setResults] = useState<AuditResultRecord[]>([]);
  const [score, setScore] = useState<number>(0);

  const activeAuditCase = AUDIT_CASES[currentCaseIndex];

  // Mount Three.js engine once outside React state re-renders
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const engine = new FactorySceneEngine(container, {
      onSelectZone: (zId) => {
        soundEngine.playZoneFocus();
        setActiveZone(zId);
      },
      onHoverZone: (zId) => {
        setHoveredZone(zId);
      },
    });
    engineRef.current = engine;

    const canvas = container.querySelector('canvas');
    const handleLost = (e: Event) => {
      e.preventDefault();
      setWebglLost(true);
    };
    const handleRestored = () => {
      setWebglLost(false);
    };
    canvas?.addEventListener('webglcontextlost', handleLost);
    canvas?.addEventListener('webglcontextrestored', handleRestored);

    return () => {
      canvas?.removeEventListener('webglcontextlost', handleLost);
      canvas?.removeEventListener('webglcontextrestored', handleRestored);
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Sync React state into Three.js engine without tearing down scene
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setSimulationState({
      activeZone,
      activeFlow,
      simSpeed,
      isTitleScreen: screen === 'title',
      interactionMode: mode,
      auditTargetZone: mode === 'audit' && activeAuditCase ? activeAuditCase.zoneId : null,
    });
  }, [activeZone, activeFlow, simSpeed, screen, mode, activeAuditCase]);

  const handleStart = useCallback((selectedMode: InteractionMode) => {
    soundEngine.playStamp();
    setMode(selectedMode);
    setScreen('playing');
    if (selectedMode === 'audit') {
      const firstCase = AUDIT_CASES[0];
      setCurrentCaseIndex(0);
      setResults([]);
      setScore(0);
      setActiveZone(firstCase.zoneId);
      setActiveFlow(firstCase.flowId);
    } else {
      setActiveZone('overview');
      setActiveFlow('all');
    }
  }, []);

  const handleSelectZone = useCallback((zId: ZoneId) => {
    soundEngine.playZoneFocus();
    setActiveZone(zId);
    engineRef.current?.focusZone(zId);
  }, []);

  const handleSelectFlow = useCallback((fId: FlowStageId) => {
    soundEngine.playClick();
    setActiveFlow(fId);
  }, []);

  const handleChangeMode = useCallback(
    (nextMode: InteractionMode) => {
      soundEngine.playClick();
      setMode(nextMode);
      if (nextMode === 'audit' && activeAuditCase) {
        setActiveZone(activeAuditCase.zoneId);
        setActiveFlow(activeAuditCase.flowId);
      } else {
        setActiveZone('overview');
        setActiveFlow('all');
      }
    },
    [activeAuditCase]
  );

  const handleSubmitAuditAnswer = useCallback(
    (choiceId: string) => {
      if (!activeAuditCase) return;
      if (results.some((r) => r.caseId === activeAuditCase.id)) return;

      const choice = activeAuditCase.choices.find((c) => c.id === choiceId);
      if (!choice) return;

      const pts = choice.isCorrect ? activeAuditCase.points : 0;
      if (choice.isCorrect) {
        soundEngine.playSuccess();
      } else {
        soundEngine.playWarning();
      }

      setScore((prev) => prev + pts);
      setResults((prev) => [
        ...prev,
        {
          caseId: activeAuditCase.id,
          caseNumber: activeAuditCase.caseNumber,
          title: activeAuditCase.title,
          selectedChoiceId: choiceId,
          isCorrect: choice.isCorrect,
          pointsEarned: pts,
        },
      ]);
    },
    [activeAuditCase, results]
  );

  const handleNextAuditCase = useCallback(() => {
    soundEngine.playClick();
    if (currentCaseIndex < AUDIT_CASES.length - 1) {
      const nextIdx = currentCaseIndex + 1;
      const nextCase = AUDIT_CASES[nextIdx];
      setCurrentCaseIndex(nextIdx);
      setActiveZone(nextCase.zoneId);
      setActiveFlow(nextCase.flowId);
    } else {
      soundEngine.playSuccess();
      setScreen('victory');
    }
  }, [currentCaseIndex]);

  const handleRestartAudit = useCallback(() => {
    soundEngine.playStamp();
    setMode('audit');
    setScreen('playing');
    setCurrentCaseIndex(0);
    setResults([]);
    setScore(0);
    const first = AUDIT_CASES[0];
    setActiveZone(first.zoneId);
    setActiveFlow(first.flowId);
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  // Keyboard shortcuts (Enter/Space start, Esc pause/resume, H hide dock)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        handleStart('audit');
      } else if (e.key === 'Escape' && screen !== 'title') {
        e.preventDefault();
        setScreen((prev) => (prev === 'playing' ? 'paused' : prev === 'paused' ? 'playing' : prev));
      } else if ((e.key === 'h' || e.key === 'H') && screen === 'playing') {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, handleStart]);

  const hoveredZoneObj = hoveredZone ? ZONES.find((z) => z.id === hoveredZone) : null;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#e8e4da]">
      {/* Dedicated WebGL Mount Container (never re-rendered by React UI state) */}
      <div ref={canvasMountRef} className="w-full h-full" />

      {/* Fallback if WebGL context is lost */}
      {webglLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#14181F] text-[#FAF8F4] p-6">
          <div className="max-w-md text-center space-y-3">
            <h2 className="font-display text-xl font-bold">Konteks Grafis 3D Terhenti</h2>
            <p className="text-sm text-[#CBD5E1]">
              Peramban menangguhkan konteks WebGL sementara. Muat ulang halaman untuk memulihkan simulasi pabrik 3D PT. ABC.
            </p>
          </div>
        </div>
      )}

      {/* Title Screen */}
      {screen === 'title' && <TitleOverlay onStart={handleStart} />}

      {/* Minimal Top-Left Factory Badge during Playing */}
      {screen !== 'title' && (
        <div className="fixed top-4 left-4 z-10 pointer-events-none flex items-center gap-3">
          <div className="pointer-events-auto px-3.5 py-2 rounded-lg bg-[#14181F]/92 border border-white/15 text-[#FAF8F4] shadow-lg flex items-center gap-2.5">
            <span className="font-display font-bold text-sm tracking-tight">{COMPANY_PROFILE.name}</span>
            <span className="text-[#64748B]" aria-hidden="true">·</span>
            <span className="text-xs text-[#CBD5E1]">Pabrik Sofa Isometric 3D</span>
            {hoveredZoneObj && (
              <>
                <span className="text-[#64748B]" aria-hidden="true">·</span>
                <span className="text-xs font-mono-num text-[#F59E0B]">{hoveredZoneObj.title}</span>
              </>
            )}
          </div>
        </div>
      )}

      {/* Explore Mode Inspector Sheet OR Audit Mode Case Sheet */}
      {screen === 'playing' && mode === 'explore' && (
        <ZoneInspectorCard
          activeZone={activeZone}
          activeFlow={activeFlow}
          onCloseZone={() => handleSelectZone('overview')}
          onCloseFlow={() => handleSelectFlow('all')}
        />
      )}

      {screen === 'playing' && mode === 'audit' && (
        <AuditMissionPanel
          currentCaseIndex={currentCaseIndex}
          results={results}
          score={score}
          onSubmitAnswer={handleSubmitAuditAnswer}
          onNextCase={handleNextAuditCase}
          onFocusCaseZone={() => activeAuditCase && handleSelectZone(activeAuditCase.zoneId)}
        />
      )}

      {/* Collapsible Bottom Control Dock */}
      {screen === 'playing' && (
        <BottomDock
          collapsed={dockCollapsed}
          onToggleCollapse={() => setDockCollapsed((v) => !v)}
          mode={mode}
          onChangeMode={handleChangeMode}
          activeZone={activeZone}
          onSelectZone={handleSelectZone}
          activeFlow={activeFlow}
          onSelectFlow={handleSelectFlow}
          simSpeed={simSpeed}
          onChangeSpeed={(s) => {
            soundEngine.playClick();
            setSimSpeed(s);
          }}
          muted={muted}
          onToggleMute={handleToggleMute}
          onPauseGame={() => setScreen('paused')}
        />
      )}

      {/* Pause & Victory Audit Working Paper Modal */}
      <GameModal
        screen={screen}
        score={score}
        results={results}
        onResume={() => setScreen('playing')}
        onRestartAudit={handleRestartAudit}
        onBackToTitle={() => {
          setScreen('title');
          setActiveZone('overview');
          setActiveFlow('all');
        }}
      />
    </div>
  );
}
