import { useEffect, useRef } from 'react';
import type { GameEventMap, Level5HudSnapshot } from '../game/EventBus';
import { t, type Locale } from '../game/systems/i18n';
import {
  LEVEL5_ACTIONS,
  getLevel5Action,
  getLevel5Item,
  getLevel5ItemsForWave,
  getLevel5Wave,
  type Level5ActionId,
  type Level5ItemId,
} from '../game/systems/level5Data';

interface Level5ActionPanelProps {
  locale: Locale;
  hud: Level5HudSnapshot;
  feedback: GameEventMap['level5-feedback'] | null;
  onSelectItem: (itemId: Level5ItemId) => void;
  onSubmitAction: (itemId: Level5ItemId, actionId: Level5ActionId) => void;
  onRequestHelp: (itemId?: Level5ItemId) => void;
}

export function Level5ActionPanel({
  locale,
  hud,
  feedback,
  onSelectItem,
  onSubmitAction,
  onRequestHelp,
}: Level5ActionPanelProps) {
  const actionBtnRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const selectedItemId = hud.selectedItemId ?? hud.remainingWaveItems[0] ?? null;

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
      if (keyIndex >= 0 && keyIndex < LEVEL5_ACTIONS.length) {
        const action = LEVEL5_ACTIONS[keyIndex];
        if (action) {
          event.preventDefault();
          onSubmitAction(selectedItemId, action.id);
        }
        return;
      }

      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        const buttons = actionBtnRefs.current.filter(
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
  }, [hud.status, selectedItemId, onSubmitAction, onRequestHelp]);

  if (hud.status !== 'playing' || !selectedItemId) {
    return null;
  }

  const currentWave = getLevel5Wave(hud.currentWaveId);
  const selectedItem = getLevel5Item(selectedItemId);
  const waveTotal = getLevel5ItemsForWave(hud.currentWaveId).length;
  const waveHandledCount = Math.max(0, waveTotal - hud.remainingWaveItems.length);

  const feedbackText = feedback
    ? t(
        feedback.messageKey,
        feedback.wrongActionId
          ? { action: t(getLevel5Action(feedback.wrongActionId).labelKey, undefined, locale) }
          : undefined,
        locale,
      )
    : null;

  const feedbackBadgeText = feedback
    ? feedback.kind === 'correct'
      ? feedback.waveCleared
        ? t('level5.feedback.waveClearedBadge', { points: feedback.pointsDelta }, locale)
        : feedback.recoveredFromMistake
          ? t('level5.feedback.recoveryBadge', { points: feedback.pointsDelta }, locale)
          : t('level5.feedback.correctBadge', { points: feedback.pointsDelta }, locale)
      : feedback.kind === 'help'
        ? t('level5.feedback.helpBadge', undefined, locale)
        : t('level5.feedback.wrongBadge', { boost: Math.abs(feedback.monsterDelta) }, locale)
    : null;

  return (
    <section
      className="l5-action-dock"
      aria-label={t(currentWave.nameKey, undefined, locale)}
      data-testid="l5-action-panel"
    >
      {feedback && feedbackText && feedbackBadgeText && (
        <div
          className={`l5-feedback-banner l5-feedback-banner--${feedback.kind}`}
          role="status"
          aria-live="polite"
          data-testid="l5-feedback"
          data-feedback-kind={feedback.kind}
        >
          <span className="l5-feedback-badge">{feedbackBadgeText}</span>
          <p className="l5-feedback-text">{feedbackText}</p>
        </div>
      )}

      <div className="l5-panel-card" data-testid={`l5-wave-${hud.currentWaveId}`}>
        <div className="l5-panel-top">
          <div
            className="l5-item-chips"
            role="group"
            aria-label={t(currentWave.nameKey, undefined, locale)}
          >
            {hud.remainingWaveItems.map((itemId) => {
              const def = getLevel5Item(itemId);
              const isSelected = itemId === selectedItemId;
              return (
                <button
                  key={itemId}
                  type="button"
                  className={`l5-item-chip ${isSelected ? 'l5-item-chip--selected' : ''}`}
                  aria-pressed={isSelected}
                  onClick={() => onSelectItem(itemId)}
                  data-testid={`l5-item-${itemId}`}
                >
                  <span aria-hidden="true">{def.icon}</span>
                  <span>{t(def.nameKey, undefined, locale)}</span>
                </button>
              );
            })}
          </div>

          <div className="l5-panel-meta">
            <button
              type="button"
              className="l5-help-btn"
              onClick={() => onRequestHelp(selectedItemId)}
              aria-label={t('level5.panel.helpAria', undefined, locale)}
              data-testid="l5-help-btn"
            >
              <span aria-hidden="true">💡</span>
              <span>{t('level5.panel.helpBtn', undefined, locale)}</span>
            </button>
            <span className="l5-count-badge" data-testid="l5-wave-count">
              {t(
                'level5.panel.waveCount',
                { count: waveHandledCount, total: waveTotal },
                locale,
              )}
            </span>
          </div>
        </div>

        <p className="l5-prompt" data-testid="l5-prompt">
          {t(
            currentWave.promptKey,
            { item: t(selectedItem.nameKey, undefined, locale) },
            locale,
          )}
        </p>

        <div className="l5-actions-grid">
          {LEVEL5_ACTIONS.map((action, idx) => (
            <button
              key={action.id}
              ref={(el) => {
                actionBtnRefs.current[idx] = el;
              }}
              type="button"
              className={`l5-action-btn l5-action-btn--${action.id}`}
              onClick={() => onSubmitAction(selectedItemId, action.id)}
              data-testid={`l5-action-${action.id}`}
            >
              <span className="l5-choice-key" aria-hidden="true">
                {idx + 1}
              </span>
              <span className="l5-action-icon" aria-hidden="true">
                {action.icon}
              </span>
              <span className="l5-action-text">
                <span className="l5-action-label">{t(action.labelKey, undefined, locale)}</span>
                <span className="l5-action-sub">{t(action.shortKey, undefined, locale)}</span>
              </span>
            </button>
          ))}
        </div>

        <p className="l5-key-hint">{t('level5.panel.keyHint', undefined, locale)}</p>
      </div>
    </section>
  );
}
