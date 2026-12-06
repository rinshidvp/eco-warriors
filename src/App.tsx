import { useEffect, useMemo, useRef, useState } from 'react';
import { PhaserGame } from './game/PhaserGame';
import {
  EventBus,
  type GameEventMap,
  type Level1HudSnapshot,
  type Level2HudSnapshot,
  type Level3HudSnapshot,
  type Level4HudSnapshot,
  type Level5HudSnapshot,
} from './game/EventBus';
import { t } from './game/systems/i18n';
import type { Level2StopId } from './game/systems/level2Data';
import type { Level3StepId, Level3TrailItemId } from './game/systems/level3Data';
import type { Level4BinId, Level4ItemId } from './game/systems/level4Data';
import type { Level5ActionId, Level5ItemId } from './game/systems/level5Data';
import type { BinId } from './game/systems/wasteData';
import {
  ProgressStore,
  areAllLevelsCompleted,
  type PlayableLevelId,
  type PlayerProgressV1,
  type StorageLike,
} from './game/systems/progress';
import { HomeScreen } from './components/HomeScreen';
import { LevelSelectScreen } from './components/LevelSelectScreen';
import { Level1Hud } from './components/Level1Hud';
import { Level2Hud } from './components/Level2Hud';
import { Level2DecisionCard } from './components/Level2DecisionCard';
import { Level3Hud } from './components/Level3Hud';
import { Level3ActionPanel } from './components/Level3ActionPanel';
import { Level4Hud } from './components/Level4Hud';
import { Level4ActionPanel } from './components/Level4ActionPanel';
import { Level5Hud } from './components/Level5Hud';
import { Level5ActionPanel } from './components/Level5ActionPanel';
import { PauseModal } from './components/PauseModal';
import { CompletionModal } from './components/CompletionModal';
import { UnniDialogueOverlay, type UnniToastFeedback } from './components/UnniDialogueOverlay';
import { RotateOverlay } from './components/RotateOverlay';

type Screen = 'home' | 'level-select' | 'level1' | 'level2' | 'level3' | 'level4' | 'level5';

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

function readLevel4DurationQueryParam(): number | undefined {
  try {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get('l4Time');
    if (!raw) return undefined;
    const parsed = Number(raw);
    if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 300) {
      return parsed;
    }
    return undefined;
  } catch {
    return undefined;
  }
}

export function App() {
  const progressStore = useMemo(() => new ProgressStore(getSafeLocalStorage()), []);
  const unlockAll = useMemo(() => readUnlockAllQueryParam(), []);
  const level4DurationOverride = useMemo(() => readLevel4DurationQueryParam(), []);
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

  // Level 3 UI state
  const [l3Hud, setL3Hud] = useState<Level3HudSnapshot | null>(null);
  const [l3Feedback, setL3Feedback] = useState<GameEventMap['level3-feedback'] | null>(null);
  const [l3Complete, setL3Complete] = useState<GameEventMap['level3-complete'] | null>(null);

  // Level 4 UI state
  const [l4Hud, setL4Hud] = useState<Level4HudSnapshot | null>(null);
  const [l4Feedback, setL4Feedback] = useState<GameEventMap['level4-feedback'] | null>(null);
  const [l4Complete, setL4Complete] = useState<GameEventMap['level4-complete'] | null>(null);

  // Level 5 UI state
  const [l5Hud, setL5Hud] = useState<Level5HudSnapshot | null>(null);
  const [l5Feedback, setL5Feedback] = useState<GameEventMap['level5-feedback'] | null>(null);
  const [l5Complete, setL5Complete] = useState<GameEventMap['level5-complete'] | null>(null);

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
  const l3StatusRef = useRef(l3Hud?.status ?? null);
  l3StatusRef.current = l3Hud?.status ?? null;
  const l3CompleteRef = useRef(l3Complete !== null);
  l3CompleteRef.current = l3Complete !== null;
  const l4StatusRef = useRef(l4Hud?.status ?? null);
  l4StatusRef.current = l4Hud?.status ?? null;
  const l4CompleteRef = useRef(l4Complete !== null);
  l4CompleteRef.current = l4Complete !== null;
  const l4DurationRef = useRef(level4DurationOverride);
  l4DurationRef.current = level4DurationOverride;
  const l5StatusRef = useRef(l5Hud?.status ?? null);
  l5StatusRef.current = l5Hud?.status ?? null;
  const l5CompleteRef = useRef(l5Complete !== null);
  l5CompleteRef.current = l5Complete !== null;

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

      if (sceneKey === 'Level3Scene') {
        if (screenRef.current === 'level3') {
          EventBus.emit('level3-start', {});
        } else {
          EventBus.emit('navigate-scene', { mode: 'menu' });
        }
        return;
      }

      if (sceneKey === 'Level4Scene') {
        if (screenRef.current === 'level4') {
          EventBus.emit('level4-start', {
            ...(l4DurationRef.current !== undefined ? { durationSec: l4DurationRef.current } : {}),
          });
        } else {
          EventBus.emit('navigate-scene', { mode: 'menu' });
        }
        return;
      }

      if (sceneKey === 'Level5Scene') {
        if (screenRef.current === 'level5') {
          EventBus.emit('level5-start', {});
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
      } else if (screenRef.current === 'level3') {
        EventBus.emit('navigate-scene', { mode: 'level3' });
      } else if (screenRef.current === 'level4') {
        EventBus.emit('navigate-scene', { mode: 'level4' });
      } else if (screenRef.current === 'level5') {
        EventBus.emit('navigate-scene', { mode: 'level5' });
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

    const offL3State = EventBus.on('level3-state', (snapshot) => {
      setL3Hud(snapshot);
    });

    const offL3Feedback = EventBus.on('level3-feedback', (payload) => {
      setL3Feedback(payload);
    });

    const offL3Complete = EventBus.on('level3-complete', (summary) => {
      setL3Feedback(null);
      setL3Complete(summary);
      if (summary.won) {
        const updated = progressStore.recordLevelWin(3, summary.score, summary.stars);
        setProgress(updated);
      }
    });

    const offL4State = EventBus.on('level4-state', (snapshot) => {
      setL4Hud(snapshot);
    });

    const offL4Feedback = EventBus.on('level4-feedback', (payload) => {
      setL4Feedback(payload);
    });

    const offL4Complete = EventBus.on('level4-complete', (summary) => {
      setL4Feedback(null);
      setL4Complete(summary);
      if (summary.won) {
        const updated = progressStore.recordLevelWin(4, summary.score, summary.stars, {
          badgeEarned: summary.superHeroBadge,
        });
        setProgress(updated);
      }
    });

    const offL5State = EventBus.on('level5-state', (snapshot) => {
      setL5Hud(snapshot);
    });

    const offL5Feedback = EventBus.on('level5-feedback', (payload) => {
      setL5Feedback(payload);
    });

    const offL5Complete = EventBus.on('level5-complete', (summary) => {
      setL5Feedback(null);
      setL5Complete(summary);
      if (summary.won) {
        const updated = progressStore.recordLevelWin(5, summary.score, summary.stars, {
          badgeEarned: summary.hksBadge,
        });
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
      offL3State();
      offL3Feedback();
      offL3Complete();
      offL4State();
      offL4Feedback();
      offL4Complete();
      offL5State();
      offL5Feedback();
      offL5Complete();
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

  // Escape key pause toggle (scoped to Levels 2, 3, 4 & 5)
  useEffect(() => {
    if (
      screen !== 'level2' &&
      screen !== 'level3' &&
      screen !== 'level4' &&
      screen !== 'level5'
    ) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.repeat) return;
      if (screen === 'level2') {
        if (l2CompleteRef.current) return;
        const status = l2StatusRef.current;
        if (!status || status === 'won' || status === 'lost') return;
        event.preventDefault();
        EventBus.emit('level2-pause', { paused: status !== 'paused' });
      } else if (screen === 'level3') {
        if (l3CompleteRef.current) return;
        const status = l3StatusRef.current;
        if (!status || status === 'won') return;
        event.preventDefault();
        EventBus.emit('level3-pause', { paused: status !== 'paused' });
      } else if (screen === 'level4') {
        if (l4CompleteRef.current) return;
        const status = l4StatusRef.current;
        if (!status || status === 'won' || status === 'lost') return;
        event.preventDefault();
        EventBus.emit('level4-pause', { paused: status !== 'paused' });
      } else if (screen === 'level5') {
        if (l5CompleteRef.current) return;
        const status = l5StatusRef.current;
        if (!status || status === 'won' || status === 'lost') return;
        event.preventDefault();
        EventBus.emit('level5-pause', { paused: status !== 'paused' });
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [screen]);

  // Auto-dismiss Level 3 positive feedback after 2.8s; keep wrong feedback visible until retry
  useEffect(() => {
    if (!l3Feedback || l3Feedback.kind !== 'correct') return;
    const timer = window.setTimeout(() => {
      setL3Feedback(null);
    }, 2800);
    return () => window.clearTimeout(timer);
  }, [l3Feedback]);

  // Auto-dismiss Level 4 positive feedback after 2.8s; keep wrong/help visible until next action
  useEffect(() => {
    if (!l4Feedback || l4Feedback.kind !== 'correct') return;
    const timer = window.setTimeout(() => {
      setL4Feedback(null);
    }, 2800);
    return () => window.clearTimeout(timer);
  }, [l4Feedback]);

  // Auto-dismiss Level 5 positive feedback after 2.8s; keep wrong/help visible until recovery
  useEffect(() => {
    if (!l5Feedback || l5Feedback.kind !== 'correct') return;
    const timer = window.setTimeout(() => {
      setL5Feedback(null);
    }, 2800);
    return () => window.clearTimeout(timer);
  }, [l5Feedback]);

  const clearAllOverlays = () => {
    setFeedback(null);
    setCompletion(null);
    setHud(null);
    setL2Hud(null);
    setL2PraiseToast(null);
    setL2WrongFeedback(null);
    setL2Complete(null);
    setL3Hud(null);
    setL3Feedback(null);
    setL3Complete(null);
    setL4Hud(null);
    setL4Feedback(null);
    setL4Complete(null);
    setL5Hud(null);
    setL5Feedback(null);
    setL5Complete(null);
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

  const handleStartLevel3 = () => {
    const alreadyInLevel3 = screenRef.current === 'level3';
    setFeedback(null);
    setCompletion(null);
    setHud(null);
    setL2Hud(null);
    setL2PraiseToast(null);
    setL2WrongFeedback(null);
    setL2Complete(null);
    setL3Feedback(null);
    setL3Complete(null);
    if (!alreadyInLevel3) {
      setL3Hud(null);
    }
    screenRef.current = 'level3';
    setScreen('level3');
    if (alreadyInLevel3) {
      EventBus.emit('level3-start', {});
    } else {
      EventBus.emit('navigate-scene', { mode: 'level3' });
    }
  };

  const handleStartLevel4 = () => {
    const alreadyInLevel4 = screenRef.current === 'level4';
    setFeedback(null);
    setCompletion(null);
    setHud(null);
    setL2Hud(null);
    setL2PraiseToast(null);
    setL2WrongFeedback(null);
    setL2Complete(null);
    setL3Hud(null);
    setL3Feedback(null);
    setL3Complete(null);
    setL4Feedback(null);
    setL4Complete(null);
    setL5Hud(null);
    setL5Feedback(null);
    setL5Complete(null);
    if (!alreadyInLevel4) {
      setL4Hud(null);
    }
    screenRef.current = 'level4';
    setScreen('level4');
    if (alreadyInLevel4) {
      EventBus.emit('level4-start', {
        ...(l4DurationRef.current !== undefined ? { durationSec: l4DurationRef.current } : {}),
      });
    } else {
      EventBus.emit('navigate-scene', { mode: 'level4' });
    }
  };

  const handleStartLevel5 = () => {
    const alreadyInLevel5 = screenRef.current === 'level5';
    setFeedback(null);
    setCompletion(null);
    setHud(null);
    setL2Hud(null);
    setL2PraiseToast(null);
    setL2WrongFeedback(null);
    setL2Complete(null);
    setL3Hud(null);
    setL3Feedback(null);
    setL3Complete(null);
    setL4Hud(null);
    setL4Feedback(null);
    setL4Complete(null);
    setL5Feedback(null);
    setL5Complete(null);
    if (!alreadyInLevel5) {
      setL5Hud(null);
    }
    screenRef.current = 'level5';
    setScreen('level5');
    if (alreadyInLevel5) {
      EventBus.emit('level5-start', {});
    } else {
      EventBus.emit('navigate-scene', { mode: 'level5' });
    }
  };

  const handleSelectLevel = (levelId: PlayableLevelId) => {
    if (levelId === 1) {
      handleStartLevel1();
    } else if (levelId === 2) {
      handleStartLevel2();
    } else if (levelId === 3) {
      handleStartLevel3();
    } else if (levelId === 4) {
      handleStartLevel4();
    } else {
      handleStartLevel5();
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

  const handlePauseL3 = () => {
    EventBus.emit('level3-pause', { paused: true });
  };

  const handleResumeL3 = () => {
    EventBus.emit('level3-pause', { paused: false });
  };

  const handleL3SelectItem = (itemId: Level3TrailItemId) => {
    EventBus.emit('level3-select-item', { itemId });
  };

  const handleL3SortItem = (itemId: Level3TrailItemId, binId: BinId) => {
    EventBus.emit('level3-sort-item', { itemId, binId });
  };

  const handleL3Choice = (stepId: Level3StepId, choiceIndex: 0 | 1 | 2) => {
    EventBus.emit('level3-choice', { stepId, choiceIndex });
  };

  const handlePauseL4 = () => {
    EventBus.emit('level4-pause', { paused: true });
  };

  const handleResumeL4 = () => {
    EventBus.emit('level4-pause', { paused: false });
  };

  const handleL4SelectItem = (itemId: Level4ItemId) => {
    EventBus.emit('level4-select-item', { itemId });
  };

  const handleL4SortItem = (itemId: Level4ItemId, binId: Level4BinId) => {
    EventBus.emit('level4-sort-item', { itemId, binId });
  };

  const handleL4Help = (itemId?: Level4ItemId) => {
    EventBus.emit('level4-help', { ...(itemId ? { itemId } : {}) });
  };

  const handlePauseL5 = () => {
    EventBus.emit('level5-pause', { paused: true });
  };

  const handleResumeL5 = () => {
    EventBus.emit('level5-pause', { paused: false });
  };

  const handleL5SelectItem = (itemId: Level5ItemId) => {
    EventBus.emit('level5-select-item', { itemId });
  };

  const handleL5Action = (itemId: Level5ItemId, actionId: Level5ActionId) => {
    EventBus.emit('level5-action', { itemId, actionId });
  };

  const handleL5Help = (itemId?: Level5ItemId) => {
    EventBus.emit('level5-help', { ...(itemId ? { itemId } : {}) });
  };

  const allFiveCompleted = areAllLevelsCompleted(progress);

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

        {screen === 'level3' && l3Hud && (
          <>
            <Level3Hud
              locale={progress.locale}
              hud={l3Hud}
              soundMuted={progress.soundMuted}
              onPause={handlePauseL3}
              onToggleMute={handleToggleMute}
            />
            {l3Hud.status === 'playing' && !l3Complete && (
              <Level3ActionPanel
                locale={progress.locale}
                hud={l3Hud}
                feedback={l3Feedback}
                onSelectItem={handleL3SelectItem}
                onSortItem={handleL3SortItem}
                onChoose={handleL3Choice}
              />
            )}
            {l3Hud.status === 'paused' && !l3Complete && (
              <PauseModal
                locale={progress.locale}
                onResume={handleResumeL3}
                onRestart={handleStartLevel3}
                onLevelSelect={handleGoLevelSelect}
              />
            )}
            {l3Complete && (
              <CompletionModal
                locale={progress.locale}
                result={{ levelId: 3, ...l3Complete }}
                bestScore={progress.levels[3]?.bestScore ?? 0}
                onReplay={handleStartLevel3}
                onLevelSelect={handleGoLevelSelect}
                onNextLevel={handleStartLevel4}
              />
            )}
          </>
        )}

        {screen === 'level4' && l4Hud && (
          <>
            <Level4Hud
              locale={progress.locale}
              hud={l4Hud}
              soundMuted={progress.soundMuted}
              onPause={handlePauseL4}
              onToggleMute={handleToggleMute}
            />
            {l4Hud.status === 'playing' && !l4Complete && (
              <Level4ActionPanel
                locale={progress.locale}
                hud={l4Hud}
                feedback={l4Feedback}
                onSelectItem={handleL4SelectItem}
                onSortItem={handleL4SortItem}
                onRequestHelp={handleL4Help}
              />
            )}
            {l4Hud.status === 'paused' && !l4Complete && (
              <PauseModal
                locale={progress.locale}
                onResume={handleResumeL4}
                onRestart={handleStartLevel4}
                onLevelSelect={handleGoLevelSelect}
              />
            )}
            {l4Complete && (
              <CompletionModal
                locale={progress.locale}
                result={{ levelId: 4, ...l4Complete }}
                bestScore={progress.levels[4]?.bestScore ?? 0}
                allFiveCompleted={allFiveCompleted}
                onReplay={handleStartLevel4}
                onLevelSelect={handleGoLevelSelect}
                onNextLevel={handleStartLevel5}
              />
            )}
          </>
        )}

        {screen === 'level5' && l5Hud && (
          <>
            <Level5Hud
              locale={progress.locale}
              hud={l5Hud}
              soundMuted={progress.soundMuted}
              onPause={handlePauseL5}
              onToggleMute={handleToggleMute}
            />
            {l5Hud.status === 'playing' && !l5Complete && (
              <Level5ActionPanel
                locale={progress.locale}
                hud={l5Hud}
                feedback={l5Feedback}
                onSelectItem={handleL5SelectItem}
                onSubmitAction={handleL5Action}
                onRequestHelp={handleL5Help}
              />
            )}
            {l5Hud.status === 'paused' && !l5Complete && (
              <PauseModal
                locale={progress.locale}
                onResume={handleResumeL5}
                onRestart={handleStartLevel5}
                onLevelSelect={handleGoLevelSelect}
              />
            )}
            {l5Complete && (
              <CompletionModal
                locale={progress.locale}
                result={{ levelId: 5, ...l5Complete }}
                bestScore={progress.levels[5]?.bestScore ?? 0}
                allFiveCompleted={allFiveCompleted}
                onReplay={handleStartLevel5}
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
