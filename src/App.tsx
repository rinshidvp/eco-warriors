import { useEffect, useMemo, useRef, useState } from 'react';
import { PhaserGame } from './game/PhaserGame';
import {
  EventBus,
  type GameEventMap,
  type Level1HudSnapshot,
  type Level2HudSnapshot,
} from './game/EventBus';
import { t } from './game/systems/i18n';
import type { Level2StopId } from './game/systems/level2Data';
import {
  ProgressStore,
  type PlayableLevelId,
  type PlayerProgressV1,
  type StorageLike,
} from './game/systems/progress';
import { HomeScreen } from './components/HomeScreen';
import { LevelSelectScreen } from './components/LevelSelectScreen';
import { Level1Hud } from './components/Level1Hud';
import { Level2Hud } from './components/Level2Hud';
import { Level2DecisionCard } from './components/Level2DecisionCard';
import { PauseModal } from './components/PauseModal';
import { CompletionModal } from './components/CompletionModal';
import { UnniDialogueOverlay, type UnniToastFeedback } from './components/UnniDialogueOverlay';
import { RotateOverlay } from './components/RotateOverlay';

type Screen = 'home' | 'level-select' | 'level1' | 'level2';

function getSafeLocalStorage(): StorageLike | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function readUnlockAllQueryParam(): boolean {
  try {
    const params = new URLSearchParams(window.location.search);
    return params.get('unlockAll') === '1';
  } catch {
    return false;
  }
}

export function App() {
  const progressStore = useMemo(() => new ProgressStore(getSafeLocalStorage()), []);
  const unlockAll = useMemo(() => readUnlockAllQueryParam(), []);
  const [progress, setProgress] = useState<PlayerProgressV1>(() => progressStore.load());
  const [screen, setScreen] = useState<Screen>('home');

  // Level 1 UI state
  const [hud, setHud] = useState<Level1HudSnapshot | null>(null);
  const [feedback, setFeedback] = useState<UnniToastFeedback | null>(null);
  const [completion, setCompletion] = useState<GameEventMap['level1-complete'] | null>(null);

  // Level 2 UI state
  const [l2Hud, setL2Hud] = useState<Level2HudSnapshot | null>(null);
  const [l2PraiseToast, setL2PraiseToast] = useState<UnniToastFeedback | null>(null);
  const [l2WrongFeedback, setL2WrongFeedback] = useState<GameEventMap['level2-feedback'] | null>(
    null,
  );
  const [l2Complete, setL2Complete] = useState<GameEventMap['level2-complete'] | null>(null);

  const soundMutedRef = useRef(progress.soundMuted);
  soundMutedRef.current = progress.soundMuted;
  const localeRef = useRef(progress.locale);
  localeRef.current = progress.locale;
  const screenRef = useRef(screen);
  screenRef.current = screen;
  const l2StatusRef = useRef(l2Hud?.status ?? null);
  l2StatusRef.current = l2Hud?.status ?? null;
  const l2CompleteRef = useRef(l2Complete !== null);
  l2CompleteRef.current = l2Complete !== null;

  useEffect(() => {
    const offReady = EventBus.on('scene-ready', ({ sceneKey }) => {
      EventBus.emit('audio-mute-set', { muted: soundMutedRef.current });
      if (sceneKey === 'Level2Scene') {
        if (screenRef.current === 'level2') {
          EventBus.emit('level2-start', {});
        } else {
          EventBus.emit('navigate-scene', { mode: 'menu' });
        }
        return;
      }

      if (screenRef.current === 'level1') {
        EventBus.emit('navigate-scene', { mode: 'level1' });
        EventBus.emit('level1-start', {});
      } else if (screenRef.current === 'level2') {
        EventBus.emit('navigate-scene', { mode: 'level2' });
      } else {
        EventBus.emit('navigate-scene', { mode: 'menu' });
      }
    });

    const offState = EventBus.on('level1-state', (snapshot) => {
      setHud(snapshot);
    });

    const offFeedback = EventBus.on('level1-feedback', (payload) => {
      const badgeText =
        payload.pointsDelta > 0
          ? `+${payload.pointsDelta}`
          : payload.pointsDelta < 0
            ? `${payload.pointsDelta}`
            : '💡';
      setFeedback({
        kind: payload.kind,
        messageKey: payload.messageKey,
        badgeText,
      });
    });

    const offComplete = EventBus.on('level1-complete', (summary) => {
      setCompletion(summary);
      if (summary.won) {
        const updated = progressStore.recordLevelWin(1, summary.score, summary.stars);
        setProgress(updated);
      }
    });

    const offL2State = EventBus.on('level2-state', (snapshot) => {
      setL2Hud(snapshot);
      if (snapshot.status === 'racing' || snapshot.status === 'decision') {
        setL2WrongFeedback(null);
      }
    });

    const offL2Feedback = EventBus.on('level2-feedback', (payload) => {
      if (payload.kind === 'correct') {
        setL2WrongFeedback(null);
        setL2PraiseToast({
          kind: 'correct',
          messageKey: payload.tipKey,
          badgeText: t(
            'level2.feedback.boostBadge',
            { points: payload.pointsDelta },
            localeRef.current,
          ),
        });
      } else {
        setL2PraiseToast(null);
        setL2WrongFeedback(payload);
      }
    });

    const offL2Complete = EventBus.on('level2-complete', (summary) => {
      setL2PraiseToast(null);
      setL2WrongFeedback(null);
      setL2Complete(summary);
      if (summary.won) {
        const updated = progressStore.recordLevelWin(2, summary.score, summary.stars);
        setProgress(updated);
      }
    });

    return () => {
      offReady();
      offState();
      offFeedback();
      offComplete();
      offL2State();
      offL2Feedback();
      offL2Complete();
    };
  }, [progressStore]);

  // Auto-dismiss Level 1 feedback toast
  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => {
      setFeedback(null);
    }, 3500);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  // Auto-dismiss Level 2 correct-choice Speed Boost toast (~1.6s)
  useEffect(() => {
    if (!l2PraiseToast) return;
    const timer = window.setTimeout(() => {
      setL2PraiseToast(null);
    }, 1650);
    return () => window.clearTimeout(timer);
  }, [l2PraiseToast]);

  // Escape key pause toggle (scoped to Level 2)
  useEffect(() => {
    if (screen !== 'level2') return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.repeat || l2CompleteRef.current) return;
      const status = l2StatusRef.current;
      if (!status || status === 'won' || status === 'lost') return;
      event.preventDefault();
      EventBus.emit('level2-pause', { paused: status !== 'paused' });
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [screen]);

  const clearAllOverlays = () => {
    setFeedback(null);
    setCompletion(null);
    setHud(null);
    setL2Hud(null);
    setL2PraiseToast(null);
    setL2WrongFeedback(null);
    setL2Complete(null);
  };

  const handleToggleMute = () => {
    const nextMuted = !progress.soundMuted;
    const updated = progressStore.setSoundMuted(nextMuted);
    setProgress(updated);
    EventBus.emit('audio-mute-set', { muted: nextMuted });
  };

  const handleGoLevelSelect = () => {
    clearAllOverlays();
    screenRef.current = 'level-select';
    setScreen('level-select');
    EventBus.emit('navigate-scene', { mode: 'menu' });
  };

  const handleGoHome = () => {
    clearAllOverlays();
    screenRef.current = 'home';
    setScreen('home');
    EventBus.emit('navigate-scene', { mode: 'menu' });
  };

  const handleStartLevel1 = () => {
    clearAllOverlays();
    screenRef.current = 'level1';
    setScreen('level1');
    EventBus.emit('navigate-scene', { mode: 'level1' });
    EventBus.emit('level1-start', {});
  };

  const handleStartLevel2 = () => {
    const alreadyInLevel2 = screenRef.current === 'level2';
    setFeedback(null);
    setCompletion(null);
    setHud(null);
    setL2PraiseToast(null);
    setL2WrongFeedback(null);
    setL2Complete(null);
    if (!alreadyInLevel2) {
      setL2Hud(null);
    }
    screenRef.current = 'level2';
    setScreen('level2');
    if (alreadyInLevel2) {
      EventBus.emit('level2-start', {});
    } else {
      EventBus.emit('navigate-scene', { mode: 'level2' });
    }
  };

  const handleSelectLevel = (levelId: PlayableLevelId) => {
    if (levelId === 1) {
      handleStartLevel1();
    } else {
      handleStartLevel2();
    }
  };

  const handlePauseL1 = () => {
    EventBus.emit('level1-pause', { paused: true });
  };

  const handleResumeL1 = () => {
    EventBus.emit('level1-pause', { paused: false });
  };

  const handlePauseL2 = () => {
    EventBus.emit('level2-pause', { paused: true });
  };

  const handleResumeL2 = () => {
    EventBus.emit('level2-pause', { paused: false });
  };

  const handleL2Choice = (stopId: Level2StopId, choiceIndex: 0 | 1) => {
    EventBus.emit('level2-choice', { stopId, choiceIndex });
  };

  const handleL2Continue = () => {
    EventBus.emit('level2-continue', {});
  };

  return (
    <main className="app-shell">
      <PhaserGame />

      <div className="ui-overlay-root">
        {screen === 'home' && (
          <HomeScreen
            locale={progress.locale}
            soundMuted={progress.soundMuted}
            onPlay={handleGoLevelSelect}
            onToggleMute={handleToggleMute}
          />
        )}

        {screen === 'level-select' && (
          <LevelSelectScreen
            locale={progress.locale}
            progress={progress}
            unlockAll={unlockAll}
            onSelectLevel={handleSelectLevel}
            onBackHome={handleGoHome}
            onToggleMute={handleToggleMute}
          />
        )}

        {screen === 'level1' && hud && (
          <>
            <Level1Hud
              locale={progress.locale}
              hud={hud}
              soundMuted={progress.soundMuted}
              onPause={handlePauseL1}
              onToggleMute={handleToggleMute}
            />
            {feedback && !completion && (
              <UnniDialogueOverlay locale={progress.locale} feedback={feedback} />
            )}
            {hud.status === 'paused' && !completion && (
              <PauseModal
                locale={progress.locale}
                onResume={handleResumeL1}
                onRestart={handleStartLevel1}
                onLevelSelect={handleGoLevelSelect}
              />
            )}
            {completion && (
              <CompletionModal
                locale={progress.locale}
                result={{ levelId: 1, ...completion }}
                bestScore={progress.levels[1]?.bestScore ?? 0}
                onReplay={handleStartLevel1}
                onLevelSelect={handleGoLevelSelect}
              />
            )}
          </>
        )}

        {screen === 'level2' && l2Hud && (
          <>
            <Level2Hud
              locale={progress.locale}
              hud={l2Hud}
              soundMuted={progress.soundMuted}
              onPause={handlePauseL2}
              onToggleMute={handleToggleMute}
            />
            {l2PraiseToast && l2Hud.status !== 'paused' && !l2Complete && (
              <UnniDialogueOverlay locale={progress.locale} feedback={l2PraiseToast} />
            )}
            {(l2Hud.status === 'decision' || l2Hud.status === 'feedback_wrong') && !l2Complete && (
              <Level2DecisionCard
                locale={progress.locale}
                mode={l2Hud.status}
                activeStop={l2Hud.activeStop}
                wrongFeedback={l2WrongFeedback}
                energy={l2Hud.energy}
                onChoose={handleL2Choice}
                onContinue={handleL2Continue}
              />
            )}
            {l2Hud.status === 'paused' && !l2Complete && (
              <PauseModal
                locale={progress.locale}
                onResume={handleResumeL2}
                onRestart={handleStartLevel2}
                onLevelSelect={handleGoLevelSelect}
              />
            )}
            {l2Complete && (
              <CompletionModal
                locale={progress.locale}
                result={{ levelId: 2, ...l2Complete }}
                bestScore={progress.levels[2]?.bestScore ?? 0}
                onReplay={handleStartLevel2}
                onLevelSelect={handleGoLevelSelect}
              />
            )}
          </>
        )}
      </div>

      <RotateOverlay />
    </main>
  );
}
