import type { Level3HudSnapshot } from '../game/EventBus';
import { t, type Locale, type TranslationKey } from '../game/systems/i18n';
import { LEVEL3_TOTAL_SCENES } from '../game/systems/level3Engine';

interface Level3HudProps {
  locale: Locale;
  hud: Level3HudSnapshot;
  soundMuted: boolean;
  onPause: () => void;
  onToggleMute: () => void;
}

const SCENE_NAME_KEYS: Readonly<Record<1 | 2 | 3, TranslationKey>> = {
  1: 'level3.hud.scene1Name',
  2: 'level3.hud.scene2Name',
  3: 'level3.hud.scene3Name',
};

export function Level3Hud({
  locale,
  hud,
  soundMuted,
  onPause,
  onToggleMute,
}: Level3HudProps) {
  const progressPct = Math.max(0, Math.min(100, Math.round(hud.progressRatio * 100)));
  const sceneName = t(SCENE_NAME_KEYS[hud.sceneId], undefined, locale);

  return (
    <header
      className="hud-bar l3-hud-bar"
      aria-label={t('level3.hud.ariaLabel', undefined, locale)}
      data-testid="l3-hud"
    >
      <div className="hud-group hud-group--left">
        <button
          type="button"
          className="hud-icon-btn"
          onClick={onPause}
          aria-label={t('hud.pause', undefined, locale)}
          data-testid="l3-hud-pause"
        >
          <span aria-hidden="true">⏸</span>
        </button>
        <button
          type="button"
          className="hud-icon-btn"
          onClick={onToggleMute}
          aria-pressed={soundMuted}
          aria-label={t(soundMuted ? 'audio.unmute' : 'audio.mute', undefined, locale)}
          data-testid="l3-hud-mute"
        >
          <span aria-hidden="true">{soundMuted ? '🔇' : '🔊'}</span>
        </button>
      </div>

      <div className="hud-group hud-group--center l3-hud-center">
        <div className="hud-pill l3-scene-pill" data-testid="l3-hud-scene">
          🦊 {t('level3.hud.sceneProgress', { current: hud.sceneId, total: LEVEL3_TOTAL_SCENES }, locale)}{' '}
          · {sceneName}
        </div>
        <div
          className="l3-progressbar"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progressPct}
          aria-label={t('level3.hud.progressAria', { percent: progressPct }, locale)}
          data-testid="l3-hud-progress"
        >
          <div className="l3-progressbar-track">
            <div className="l3-progressbar-fill" style={{ width: `${progressPct}%` }} />
          </div>
          <span className="l3-progressbar-pct">{progressPct}%</span>
        </div>
      </div>

      <div className="hud-group hud-group--right">
        {hud.sceneId === 2 && (
          <div
            className={`hud-pill l3-pocket-pill ${hud.hasPocketedWrapper ? 'l3-pocket-pill--full' : ''}`}
            data-testid="l3-hud-pocket"
          >
            🎒{' '}
            {t(
              hud.hasPocketedWrapper ? 'level3.hud.pocketFull' : 'level3.hud.pocketEmpty',
              undefined,
              locale,
            )}
          </div>
        )}
        <div className="hud-pill hud-score" data-testid="l3-hud-score">
          ⭐ {t('hud.score', { score: hud.score }, locale)}
        </div>
      </div>
    </header>
  );
}
