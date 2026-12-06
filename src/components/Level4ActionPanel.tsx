import { useEffect, useRef } from 'react';
import type { GameEventMap, Level4HudSnapshot } from '../game/EventBus';
import { t, type Locale } from '../game/systems/i18n';
import {
  LEVEL4_BINS,
  getLevel4Bin,
  getLevel4Item,
  getLevel4ItemsForRoom,
  getLevel4Room,
  type Level4BinId,
  type Level4ItemId,
} from '../game/systems/level4Data';

interface Level4ActionPanelProps {
  locale: Locale;
  hud: Level4HudSnapshot;
  feedback: GameEventMap['level4-feedback'] | null;
  onSelectItem: (itemId: Level4ItemId) => void;
  onSortItem: (itemId: Level4ItemId, binId: Level4BinId) => void;
  onRequestHelp: (itemId?: Level4ItemId) => void;
}

export function Level4ActionPanel({
  locale,
  hud,
  feedback,
  onSelectItem,
  onSortItem,
  onRequestHelp,
}: Level4ActionPanelProps) {
  const binBtnRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const selectedItemId = hud.selectedItemId ?? hud.remainingRoomItems[0] ?? null;

  useEffect(() => {
    if (hud.status !== 'playing' || !selectedItemId) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.altKey || event.metaKey) {
        return;
      }

      if (event.key === 'h' || event.key === 'H' || event.key === '?') {
        event.preventDefault();
        onRequestHelp(selectedItemId);
        return;
      }

      const keyIndex = Number(event.key) - 1;
      if (keyIndex >= 0 && keyIndex < LEVEL4_BINS.length) {
        const bin = LEVEL4_BINS[keyIndex];
        if (bin) {
          event.preventDefault();
          onSortItem(selectedItemId, bin.id);
        }
        return;
      }

      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        const buttons = binBtnRefs.current.filter(
          (btn): btn is HTMLButtonElement => btn !== null && !btn.disabled,
        );
        if (buttons.length === 0) return;
        const currentIdx = buttons.findIndex((btn) => btn === document.activeElement);
        const dir = event.key === 'ArrowRight' ? 1 : -1;
        const nextIdx =
          currentIdx === -1
            ? 0
            : (currentIdx + dir + buttons.length) % buttons.length;
        event.preventDefault();
        buttons[nextIdx]?.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [hud.status, selectedItemId, onSortItem, onRequestHelp]);

  if (hud.status !== 'playing' || !selectedItemId) {
    return null;
  }

  const currentRoom = getLevel4Room(hud.currentRoomId);
  const selectedItem = getLevel4Item(selectedItemId);
  const roomTotal = getLevel4ItemsForRoom(hud.currentRoomId).length;
  const roomCleanedCount = Math.max(0, roomTotal - hud.remainingRoomItems.length);

  const feedbackText = feedback
    ? t(
        feedback.messageKey,
        feedback.wrongBinId
          ? { bin: t(getLevel4Bin(feedback.wrongBinId).labelKey, undefined, locale) }
          : undefined,
        locale,
      )
    : null;

  const feedbackBadgeText = feedback
    ? feedback.kind === 'correct'
      ? feedback.roomCleared
        ? t('level4.feedback.roomClearedBadge', { points: feedback.pointsDelta }, locale)
        : t('level4.feedback.correctBadge', { points: feedback.pointsDelta }, locale)
      : feedback.kind === 'help'
        ? t('level4.feedback.helpBadge', undefined, locale)
        : t('level4.feedback.wrongBadge', undefined, locale)
    : null;

  return (
    <section
      className="l4-action-dock"
      aria-label={t(currentRoom.nameKey, undefined, locale)}
      data-testid="l4-action-panel"
    >
      {feedback && feedbackText && feedbackBadgeText && (
        <div
          className={`l4-feedback-banner l4-feedback-banner--${feedback.kind}`}
          role="status"
          aria-live="polite"
          data-testid="l4-feedback"
          data-feedback-kind={feedback.kind}
        >
          <span className="l4-feedback-badge">{feedbackBadgeText}</span>
          <p className="l4-feedback-text">{feedbackText}</p>
        </div>
      )}

      <div className="l4-panel-card" data-testid={`l4-room-${hud.currentRoomId}`}>
        <div className="l4-panel-top">
          <div
            className="l4-item-chips"
            role="group"
            aria-label={t(currentRoom.nameKey, undefined, locale)}
          >
            {hud.remainingRoomItems.map((itemId) => {
              const def = getLevel4Item(itemId);
              const isSelected = itemId === selectedItemId;
              return (
                <button
                  key={itemId}
                  type="button"
                  className={`l4-item-chip ${isSelected ? 'l4-item-chip--selected' : ''}`}
                  aria-pressed={isSelected}
                  onClick={() => onSelectItem(itemId)}
                  data-testid={`l4-item-${itemId}`}
                >
                  <span aria-hidden="true">{def.icon}</span>
                  <span>{t(def.nameKey, undefined, locale)}</span>
                </button>
              );
            })}
          </div>

          <div className="l4-panel-meta">
            <button
              type="button"
              className="l4-help-btn"
              onClick={() => onRequestHelp(selectedItemId)}
              aria-label={t('level4.panel.helpAria', undefined, locale)}
              data-testid="l4-help-btn"
            >
              <span aria-hidden="true">💡</span>
              <span>{t('level4.panel.helpBtn', undefined, locale)}</span>
            </button>
            <span className="l4-count-badge" data-testid="l4-room-count">
              {t(
                'level4.panel.roomCount',
                { count: roomCleanedCount, total: roomTotal },
                locale,
              )}
            </span>
          </div>
        </div>

        <p className="l4-prompt" data-testid="l4-prompt">
          {t(
            currentRoom.promptKey,
            { item: t(selectedItem.nameKey, undefined, locale) },
            locale,
          )}
        </p>

        <div className="l4-bins-grid">
          {LEVEL4_BINS.map((bin, idx) => (
            <button
              key={bin.id}
              ref={(el) => {
                binBtnRefs.current[idx] = el;
              }}
              type="button"
              className={`l4-bin-btn l4-bin-btn--${bin.id}`}
              onClick={() => onSortItem(selectedItemId, bin.id)}
              data-testid={`l4-bin-${bin.id}`}
            >
              <span className="l4-choice-key" aria-hidden="true">
                {idx + 1}
              </span>
              <span className="l4-bin-icon" aria-hidden="true">
                {bin.icon}
              </span>
              <span className="l4-bin-text">
                <span className="l4-bin-label">{t(bin.labelKey, undefined, locale)}</span>
                <span className="l4-bin-sub">{t(bin.shortKey, undefined, locale)}</span>
              </span>
            </button>
          ))}
        </div>

        <p className="l4-key-hint">{t('level4.panel.keyHint', undefined, locale)}</p>
      </div>
    </section>
  );
}
