import type { Level2HudSnapshot } from '../game/EventBus';
import { t, type Locale } from '../game/systems/i18n';

interface Level2HudProps {
  locale: Locale;
  hud: Level2HudSnapshot;
  soundMuted: boolean;
  onPause: () => void;
  onToggleMute: () => void;
}

function clampPercent(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function Level2Hud({
  locale,
  hud,
  soundMuted,
  onPause,
  onToggleMute,
}: Level2HudProps) {
  const energyPct = clampPercent(hud.energy);
  const energyTier = energyPct >= 60 ? 'high' : energyPct >= 30 ? 'mid' : 'low';
  const routePct = clampPercent(hud.routeProgress * 100);
  const basePct = 10 + routePct * 0.78;
  const leadShift = Math.max(-10, Math.min(10, hud.leadDelta * 1.1));
  const unniPct = clampPercent(Math.max(4, Math.min(96, basePct + leadShift)));
  const rivalPct = clampPercent(Math.max(4, Math.min(96, basePct - leadShift)));
  const stopDisplayNumber = Math.min(hud.completedStops + 1, hud.totalStops);
  const isFinishSprint = hud.completedStops >= hud.totalStops;

  return (
    <header
      className="hud-bar l2-hud-bar"
      aria-label={t('level2.hud.ariaLabel', undefined, locale)}
      data-testid="l2-hud"
    >
      <div className="hud-group hud-group--left">
        <button
          type="button"
          className="hud-icon-btn"
          onClick={onPause}
          aria-label={t('hud.pause', undefined, locale)}
          data-testid="l2-hud-pause"
        >
          <span aria-hidden="true">⏸</span>
        </button>
        <button
          type="button"
          className="hud-icon-btn"
          onClick={onToggleMute}
          aria-pressed={soundMuted}
          aria-label={t(soundMuted ? 'audio.unmute' : 'audio.mute', undefined, locale)}
          data-testid="l2-hud-mute"
        >
          <span aria-hidden="true">{soundMuted ? '🔇' : '🔊'}</span>
        </button>
      </div>

      <div className="hud-group hud-group--center l2-hud-center">
        <div className="hud-pill" data-testid="l2-hud-stop">
          {isFinishSprint
            ? t('level2.hud.finishSprint', undefined, locale)
            : t(
                'level2.hud.stopProgress',
                { current: stopDisplayNumber, total: hud.totalStops },
                locale,
              )}
        </div>
        <div
          className="l2-racebar"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={routePct}
          aria-label={t('level2.hud.raceBarAria', { percent: routePct }, locale)}
          data-testid="l2-hud-racebar"
        >
          <div className="l2-racebar-track">
            <div className="l2-racebar-fill" style={{ width: `${routePct}%` }} />
            <span
              className="l2-racebar-marker l2-racebar-marker--rival"
              style={{ left: `${rivalPct}%` }}
              title={t('level2.hud.rivalLabel', undefined, locale)}
              aria-hidden="true"
            >
              🛵
            </span>
            <span
              className="l2-racebar-marker l2-racebar-marker--unni"
              style={{ left: `${unniPct}%` }}
              title={t('level2.hud.unniLabel', undefined, locale)}
              aria-hidden="true"
            >
              🏃
            </span>
            <span className="l2-racebar-flag" aria-hidden="true">
              🏁
            </span>
          </div>
        </div>
      </div>

      <div className="hud-group hud-group--right">
        <div
          className={`hud-pill l2-energy-pill l2-energy-pill--${energyTier}`}
          aria-label={t('level2.hud.energyAria', { percent: energyPct }, locale)}
          data-testid="l2-hud-energy"
        >
          <span className="l2-energy-label">
            ⚡ {t('level2.hud.energy', { percent: energyPct }, locale)}
          </span>
          <span className="l2-energy-track" aria-hidden="true">
            <span className="l2-energy-fill" style={{ width: `${energyPct}%` }} />
          </span>
        </div>
        <div className="hud-pill hud-score" data-testid="l2-hud-score">
          ⭐ {t('hud.score', { score: hud.score }, locale)}
        </div>
      </div>
    </header>
  );
}
