import type { Level1HudSnapshot } from '../game/EventBus';
import { t, type Locale } from '../game/systems/i18n';
import { LEVEL1_INITIAL_LIVES, LEVEL1_TIMER_URGENT_THRESHOLD } from '../game/systems/level1Engine';

interface Level1HudProps {
  locale: Locale;
  hud: Level1HudSnapshot;
  soundMuted: boolean;
  onPause: () => void;
  onToggleMute: () => void;
}

function formatTime(seconds: number): string {
  const clamped = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function Level1Hud({
  locale,
  hud,
  soundMuted,
  onPause,
  onToggleMute,
}: Level1HudProps) {
  const isUrgent = hud.status === 'playing' && hud.timeRemaining <= LEVEL1_TIMER_URGENT_THRESHOLD;

  return (
    <header className="hud-bar" aria-label={t('hud.ariaLabel', undefined, locale)}>
      <div className="hud-group hud-group--left">
        <button
          type="button"
          className="hud-icon-btn"
          onClick={onPause}
          aria-label={t('hud.pause', undefined, locale)}
          data-testid="hud-pause"
        >
          <span aria-hidden="true">⏸</span>
        </button>
        <button
          type="button"
          className="hud-icon-btn"
          onClick={onToggleMute}
          aria-pressed={soundMuted}
          aria-label={t(soundMuted ? 'audio.unmute' : 'audio.mute', undefined, locale)}
          data-testid="hud-mute"
        >
          <span aria-hidden="true">{soundMuted ? '🔇' : '🔊'}</span>
        </button>
      </div>

      <div className="hud-group hud-group--center">
        <div className="hud-pill" data-testid="hud-progress">
          {t('hud.progress', { count: hud.sortedCount, total: hud.totalItems }, locale)}
        </div>
        <div
          className={`hud-pill hud-timer ${isUrgent ? 'hud-timer--urgent' : ''}`}
          aria-label={t('hud.timerLabel', { seconds: hud.timeRemaining }, locale)}
          data-testid="hud-timer"
        >
          ⏱ {formatTime(hud.timeRemaining)}
        </div>
      </div>

      <div className="hud-group hud-group--right">
        <div className="hud-pill hud-score" data-testid="hud-score">
          ⭐ {t('hud.score', { score: hud.score }, locale)}
        </div>
        <div
          className="hud-pill hud-lives"
          aria-label={t('hud.livesLabel', { lives: hud.lives }, locale)}
          data-testid="hud-lives"
        >
          {Array.from({ length: LEVEL1_INITIAL_LIVES }, (_, idx) => (
            <span
              key={idx}
              className={idx < hud.lives ? 'heart heart--full' : 'heart heart--empty'}
              aria-hidden="true"
            >
              {idx < hud.lives ? '❤️' : '🤍'}
            </span>
          ))}
        </div>
      </div>
    </header>
  );
}
