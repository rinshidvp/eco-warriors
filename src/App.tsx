import { useEffect, useMemo, useRef, useState } from 'react';
import { PhaserGame } from './game/PhaserGame';
import { EventBus, type GameEventMap, type Level1HudSnapshot } from './game/EventBus';
import { ProgressStore, type PlayerProgressV1, type StorageLike } from './game/systems/progress';
import { HomeScreen } from './components/HomeScreen';
import { LevelSelectScreen } from './components/LevelSelectScreen';
import { Level1Hud } from './components/Level1Hud';
import { PauseModal } from './components/PauseModal';
import { CompletionModal } from './components/CompletionModal';
import { UnniDialogueOverlay } from './components/UnniDialogueOverlay';
import { RotateOverlay } from './components/RotateOverlay';

type Screen = 'home' | 'level-select' | 'level1';

function getSafeLocalStorage(): StorageLike | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function App() {
  const progressStore = useMemo(() => new ProgressStore(getSafeLocalStorage()), []);
  const [progress, setProgress] = useState<PlayerProgressV1>(() => progressStore.load());
  const [screen, setScreen] = useState<Screen>('home');
  const [hud, setHud] = useState<Level1HudSnapshot | null>(null);
  const [feedback, setFeedback] = useState<GameEventMap['level1-feedback'] | null>(null);
  const [completion, setCompletion] = useState<GameEventMap['level1-complete'] | null>(null);
  const soundMutedRef = useRef(progress.soundMuted);
  soundMutedRef.current = progress.soundMuted;
  const screenRef = useRef(screen);
  screenRef.current = screen;

  useEffect(() => {
    const offReady = EventBus.on('scene-ready', () => {
      EventBus.emit('audio-mute-set', { muted: soundMutedRef.current });
      if (screenRef.current === 'level1') {
        EventBus.emit('navigate-scene', { mode: 'level1' });
        EventBus.emit('level1-start', {});
      } else {
        EventBus.emit('navigate-scene', { mode: 'menu' });
      }
    });

    const offState = EventBus.on('level1-state', (snapshot) => {
      setHud(snapshot);
    });

    const offFeedback = EventBus.on('level1-feedback', (payload) => {
      setFeedback(payload);
    });

    const offComplete = EventBus.on('level1-complete', (summary) => {
      setCompletion(summary);
      if (summary.won) {
        const updated = progressStore.recordLevelWin(1, summary.score, summary.stars);
        setProgress(updated);
      }
    });

    return () => {
      offReady();
      offState();
      offFeedback();
      offComplete();
    };
  }, [progressStore]);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => {
      setFeedback(null);
    }, 3500);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const handleToggleMute = () => {
    const nextMuted = !progress.soundMuted;
    const updated = progressStore.setSoundMuted(nextMuted);
    setProgress(updated);
    EventBus.emit('audio-mute-set', { muted: nextMuted });
  };

  const handleGoLevelSelect = () => {
    setFeedback(null);
    setCompletion(null);
    setHud(null);
    screenRef.current = 'level-select';
    setScreen('level-select');
    EventBus.emit('navigate-scene', { mode: 'menu' });
  };

  const handleGoHome = () => {
    setFeedback(null);
    setCompletion(null);
    setHud(null);
    screenRef.current = 'home';
    setScreen('home');
    EventBus.emit('navigate-scene', { mode: 'menu' });
  };

  const handleStartLevel1 = () => {
    setFeedback(null);
    setCompletion(null);
    screenRef.current = 'level1';
    setScreen('level1');
    EventBus.emit('navigate-scene', { mode: 'level1' });
    EventBus.emit('level1-start', {});
  };

  const handlePause = () => {
    EventBus.emit('level1-pause', { paused: true });
  };

  const handleResume = () => {
    EventBus.emit('level1-pause', { paused: false });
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
            onSelectLevel1={handleStartLevel1}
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
              onPause={handlePause}
              onToggleMute={handleToggleMute}
            />
            {feedback && !completion && (
              <UnniDialogueOverlay locale={progress.locale} feedback={feedback} />
            )}
            {hud.status === 'paused' && !completion && (
              <PauseModal
                locale={progress.locale}
                onResume={handleResume}
                onRestart={handleStartLevel1}
                onLevelSelect={handleGoLevelSelect}
              />
            )}
            {completion && (
              <CompletionModal
                locale={progress.locale}
                result={completion}
                bestScore={progress.levels[1]?.bestScore ?? 0}
                onReplay={handleStartLevel1}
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
