import { useEffect, useRef } from 'react';
import type { GameEventMap, Level3HudSnapshot } from '../game/EventBus';
import { t, type Locale } from '../game/systems/i18n';
import {
  LEVEL3_BINS,
  getLevel3Bin,
  getLevel3TrailItem,
  type Level3StepId,
  type Level3TrailItemId,
} from '../game/systems/level3Data';
import type { BinId } from '../game/systems/wasteData';

interface Level3ActionPanelProps {
  locale: Locale;
  hud: Level3HudSnapshot;
  feedback: GameEventMap['level3-feedback'] | null;
  onSelectItem: (itemId: Level3TrailItemId) => void;
  onSortItem: (itemId: Level3TrailItemId, binId: BinId) => void;
  onChoose: (stepId: Level3StepId, choiceIndex: 0 | 1 | 2) => void;
}

export function Level3ActionPanel({
  locale,
  hud,
  feedback,
  onSelectItem,
  onSortItem,
  onChoose,
}: Level3ActionPanelProps) {
  const actionBtnRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const selectedItemId = hud.selectedTrailItemId ?? hud.remainingTrailItems[0] ?? null;
  const activeStep = hud.activeStep;

  useEffect(() => {
    if (hud.status !== 'playing') return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.altKey || event.metaKey) {
        return;
      }

      if (hud.sceneId === 1 && selectedItemId) {
        const keyIndex = Number(event.key) - 1;
        if (keyIndex >= 0 && keyIndex < LEVEL3_BINS.length) {
          const bin = LEVEL3_BINS[keyIndex];
          if (bin) {
            event.preventDefault();
            onSortItem(selectedItemId, bin.id);
          }
          return;
        }
      } else if (activeStep) {
        const keyIndex = Number(event.key) - 1;
        if (keyIndex === 0 || keyIndex === 1 || keyIndex === 2) {
          event.preventDefault();
          onChoose(activeStep.stepId, keyIndex);
          return;
        }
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
  }, [hud.status, hud.sceneId, selectedItemId, activeStep, onSortItem, onChoose]);

  if (hud.status !== 'playing') {
    return null;
  }

  const feedbackText = feedback
    ? t(
        feedback.messageKey,
        feedback.wrongBinId
          ? { bin: t(getLevel3Bin(feedback.wrongBinId).labelKey, undefined, locale) }
          : undefined,
        locale,
      )
    : null;

  return (
    <section
      className="l3-action-dock"
      aria-label={t(
        hud.sceneId === 1
          ? 'level3.scene1.title'
          : hud.sceneId === 2
            ? 'level3.scene2.title'
            : 'level3.scene3.title',
        undefined,
        locale,
      )}
      data-testid="l3-action-panel"
    >
      {feedback && feedbackText && (
        <div
          className={`l3-feedback-banner ${
            feedback.kind === 'correct'
              ? 'l3-feedback-banner--correct'
              : 'l3-feedback-banner--wrong'
          }`}
          role="status"
          aria-live="polite"
          data-testid="l3-feedback"
          data-feedback-kind={feedback.kind}
        >
          <span className="l3-feedback-badge">
            {feedback.kind === 'correct'
              ? t('level3.feedback.correctBadge', { points: feedback.pointsDelta }, locale)
              : t('level3.feedback.wrongBadge', undefined, locale)}
          </span>
          <p className="l3-feedback-text">{feedbackText}</p>
        </div>
      )}

      {hud.sceneId === 1 && selectedItemId && (
        <div className="l3-panel-card" data-testid="l3-scene1-panel">
          <div className="l3-panel-top">
            <div className="l3-item-chips" role="group" aria-label={t('level3.scene1.title', undefined, locale)}>
              {hud.remainingTrailItems.map((itemId) => {
                const def = getLevel3TrailItem(itemId);
                const isSelected = itemId === selectedItemId;
                return (
                  <button
                    key={itemId}
                    type="button"
                    className={`l3-item-chip ${isSelected ? 'l3-item-chip--selected' : ''}`}
                    aria-pressed={isSelected}
                    onClick={() => onSelectItem(itemId)}
                    data-testid={`l3-item-${itemId}`}
                  >
                    <span aria-hidden="true">{def.icon}</span>
                    <span>{t(def.nameKey, undefined, locale)}</span>
                  </button>
                );
              })}
            </div>
            <span className="l3-count-badge" data-testid="l3-scene1-count">
              {t(
                'level3.scene1.progress',
                { count: hud.sortedCount, total: hud.totalTrailItems },
                locale,
              )}
            </span>
          </div>

          <p className="l3-prompt" data-testid="l3-prompt">
            {t(
              'level3.scene1.prompt',
              { item: t(getLevel3TrailItem(selectedItemId).nameKey, undefined, locale) },
              locale,
            )}
          </p>

          <div className="l3-bins-grid">
            {LEVEL3_BINS.map((bin, idx) => (
              <button
                key={bin.id}
                ref={(el) => {
                  actionBtnRefs.current[idx] = el;
                }}
                type="button"
                className={`l3-bin-btn l3-bin-btn--${bin.id}`}
                onClick={() => onSortItem(selectedItemId, bin.id)}
                data-testid={`l3-bin-${bin.id}`}
              >
                <span className="l3-choice-key" aria-hidden="true">
                  {idx + 1}
                </span>
                <span className="l3-bin-icon" aria-hidden="true">
                  {bin.icon}
                </span>
                <span className="l3-bin-label">{t(bin.labelKey, undefined, locale)}</span>
              </button>
            ))}
          </div>

          <p className="l3-key-hint">{t('level3.scene1.keyHint', undefined, locale)}</p>
        </div>
      )}

      {(hud.sceneId === 2 || hud.sceneId === 3) && activeStep && (
        <div className="l3-panel-card" data-testid={`l3-step-${activeStep.stepId}`}>
          <p className="l3-prompt" data-testid="l3-prompt">
            {t(activeStep.promptKey, undefined, locale)}
          </p>

          <div className="l3-choices-grid">
            {activeStep.choices.map((choice, idx) => {
              const choiceIdx = idx as 0 | 1 | 2;
              return (
                <button
                  key={choice.id}
                  ref={(el) => {
                    actionBtnRefs.current[idx] = el;
                  }}
                  type="button"
                  className="l3-choice-btn"
                  onClick={() => onChoose(activeStep.stepId, choiceIdx)}
                  data-testid={`l3-choice-${choice.id}`}
                  data-choice-correct={choice.isCorrect ? 'true' : 'false'}
                >
                  <span className="l3-choice-key" aria-hidden="true">
                    {idx + 1}
                  </span>
                  <span className="l3-choice-icon" aria-hidden="true">
                    {choice.icon}
                  </span>
                  <span className="l3-choice-label">{t(choice.labelKey, undefined, locale)}</span>
                </button>
              );
            })}
          </div>

          <p className="l3-key-hint">
            {t(hud.sceneId === 2 ? 'level3.scene2.keyHint' : 'level3.scene3.keyHint', undefined, locale)}
          </p>
        </div>
      )}
    </section>
  );
}
