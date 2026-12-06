import type { Level4HudSnapshot } from '../game/EventBus';
import { t, type Locale } from '../game/systems/i18n';
import { LEVEL4_ROOMS, getLevel4Room } from '../game/systems/level4Data';
import {
  LEVEL4_TOTAL_ROOMS,
  LEVEL4_URGENT_THRESHOLD_SEC,
} from '../game/systems/level4Engine';

interface Level4HudProps {
  locale: Locale;
  hud: Level4HudSnapshot;
  soundMuted: boolean;
  onPause: () => void;
  onToggleMute: () => void;
}

export function Level4Hud({
  locale,
  hud,
  soundMuted,
  onPause,
  onToggleMute,
}: Level4HudProps) {
  const cleanPct = Math.max(0, Math.min(100, Math.round(hud.houseCleanRatio * 100)));
  const currentRoom = getLevel4Room(hud.currentRoomId);
  const isUrgent =
    hud.status === 'playing' &&
    hud.timeRemaining > 0 &&
    hud.timeRemaining <= LEVEL4_URGENT_THRESHOLD_SEC;

  return (
    <header
      className="hud-bar l4-hud-bar"
      aria-label={t('level4.hud.ariaLabel', undefined, locale)}
      data-testid="l4-hud"
    >
      <div className="hud-group hud-group--left">
        <button
          type="button"
          className="hud-icon-btn"
          onClick={onPause}
          aria-label={t('hud.pause', undefined, locale)}
          data-testid="l4-hud-pause"
        >
          <span aria-hidden="true">⏸</span>
        </button>
        <button
          type="button"
          className="hud-icon-btn"
          onClick={onToggleMute}
          aria-pressed={soundMuted}
          aria-label={t(soundMuted ? 'audio.unmute' : 'audio.mute', undefined, locale)}
          data-testid="l4-hud-mute"
        >
          <span aria-hidden="true">{soundMuted ? '🔇' : '🔊'}</span>
        </button>
      </div>

      <div className="hud-group hud-group--center l4-hud-center">
        <div className="hud-pill l4-room-pill" data-testid="l4-hud-room">
          <span aria-hidden="true">{currentRoom.icon}</span>{' '}
          {t(
            'level4.hud.roomProgress',
            { current: currentRoom.order, total: LEVEL4_TOTAL_ROOMS },
            locale,
          )}{' '}
          · {t(currentRoom.nameKey, undefined, locale)}
        </div>

        <div
          className="l4-cleanbar"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={cleanPct}
          aria-label={t('level4.hud.cleanlinessAria', { percent: cleanPct }, locale)}
          data-testid="l4-hud-cleanliness"
        >
          <div className="l4-room-dots" aria-hidden="true">
            {LEVEL4_ROOMS.map((room) => {
              const isCleaned = hud.cleanedRooms.includes(room.id);
              const isCurrent = hud.currentRoomId === room.id && !isCleaned;
              return (
                <span
                  key={room.id}
                  className={`l4-room-dot ${
                    isCleaned
                      ? 'l4-room-dot--clean'
                      : isCurrent
                        ? 'l4-room-dot--active'
                        : ''
                  }`}
                >
                  {isCleaned ? '✓' : room.order}
                </span>
              );
            })}
          </div>
          <div className="l4-cleanbar-track">
            <div className="l4-cleanbar-fill" style={{ width: `${cleanPct}%` }} />
          </div>
          <span className="l4-cleanbar-pct">
            {t('level4.hud.cleanPercent', { percent: cleanPct }, locale)}
          </span>
        </div>
      </div>

      <div className="hud-group hud-group--right">
        <div
          className={`hud-pill hud-timer ${isUrgent ? 'hud-timer--urgent' : ''}`}
          aria-label={t('level4.hud.timerLabel', { seconds: hud.timeRemaining }, locale)}
          data-testid="l4-hud-timer"
        >
          ⏱ {t('complete.secondsShort', { seconds: hud.timeRemaining }, locale)}
        </div>
        <div className="hud-pill hud-score" data-testid="l4-hud-score">
          ⭐ {t('hud.score', { score: hud.score }, locale)}
        </div>
      </div>
    </header>
  );
}
