import type { Level5HudSnapshot } from '../game/EventBus';
import { t, type Locale } from '../game/systems/i18n';
import { getLevel5Wave } from '../game/systems/level5Data';
import {
  LEVEL5_MONSTER_DANGER_THRESHOLD,
  LEVEL5_TOTAL_WAVES,
} from '../game/systems/level5Engine';

interface Level5HudProps {
  locale: Locale;
  hud: Level5HudSnapshot;
  soundMuted: boolean;
  onPause: () => void;
  onToggleMute: () => void;
}

export function Level5Hud({
  locale,
  hud,
  soundMuted,
  onPause,
  onToggleMute,
}: Level5HudProps) {
  const currentWave = getLevel5Wave(hud.currentWaveId);
  const monsterPct = Math.max(0, Math.min(100, Math.round(hud.monsterStrength)));
  const powerPct = Math.max(0, Math.min(100, Math.round(hud.cleanupPower)));
  const cleanPct = Math.max(0, Math.min(100, Math.round(hud.villageCleanRatio * 100)));
  const isCritical =
    hud.status === 'playing' && monsterPct >= LEVEL5_MONSTER_DANGER_THRESHOLD;

  return (
    <header
      className="hud-bar l5-hud-bar"
      aria-label={t('level5.hud.ariaLabel', undefined, locale)}
      data-testid="l5-hud"
    >
      <div className="hud-group hud-group--left">
        <button
          type="button"
          className="hud-icon-btn"
          onClick={onPause}
          aria-label={t('hud.pause', undefined, locale)}
          data-testid="l5-hud-pause"
        >
          <span aria-hidden="true">⏸</span>
        </button>
        <button
          type="button"
          className="hud-icon-btn"
          onClick={onToggleMute}
          aria-pressed={soundMuted}
          aria-label={t(soundMuted ? 'audio.unmute' : 'audio.mute', undefined, locale)}
          data-testid="l5-hud-mute"
        >
          <span aria-hidden="true">{soundMuted ? '🔇' : '🔊'}</span>
        </button>
      </div>

      <div className="hud-group hud-group--center l5-hud-center">
        <div className="hud-pill l5-wave-pill" data-testid="l5-hud-wave">
          <span aria-hidden="true">{currentWave.icon}</span>{' '}
          {t(
            'level5.hud.waveProgress',
            { current: currentWave.order, total: LEVEL5_TOTAL_WAVES },
            locale,
          )}{' '}
          · {t(currentWave.nameKey, undefined, locale)}
        </div>

        <div
          className={`l5-meter l5-meter--monster ${isCritical ? 'l5-meter--critical' : ''}`}
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={monsterPct}
          aria-label={t('level5.hud.monsterAria', { percent: monsterPct }, locale)}
          data-testid="l5-hud-monster"
        >
          <span className="l5-meter-label">
            {t('level5.hud.monsterLabel', { percent: monsterPct }, locale)}
          </span>
          <div className="l5-meter-track">
            <div className="l5-meter-fill l5-meter-fill--monster" style={{ width: `${monsterPct}%` }} />
          </div>
          {isCritical && (
            <span className="l5-critical-tag" data-testid="l5-hud-monster-warning">
              {t('level5.hud.monsterWarning', undefined, locale)}
            </span>
          )}
        </div>

        <div
          className="l5-meter l5-meter--power"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={powerPct}
          aria-label={t('level5.hud.powerAria', { percent: powerPct }, locale)}
          data-testid="l5-hud-power"
        >
          <span className="l5-meter-label">
            {t('level5.hud.powerLabel', { percent: powerPct }, locale)}
          </span>
          <div className="l5-meter-track">
            <div className="l5-meter-fill l5-meter-fill--power" style={{ width: `${powerPct}%` }} />
          </div>
        </div>
      </div>

      <div className="hud-group hud-group--right">
        <div
          className="hud-pill l5-clean-pill"
          aria-label={t('level5.hud.villageAria', { percent: cleanPct }, locale)}
          data-testid="l5-hud-clean"
        >
          🌿 {t('level5.hud.villageClean', { percent: cleanPct }, locale)}
        </div>
        <div className="hud-pill hud-score" data-testid="l5-hud-score">
          ⭐ {t('hud.score', { score: hud.score }, locale)}
        </div>
      </div>
    </header>
  );
}
