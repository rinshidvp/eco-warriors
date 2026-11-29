import { useEffect, useRef } from 'react';
import type { GameEventMap, Level2HudSnapshot } from '../game/EventBus';
import { t, type Locale } from '../game/systems/i18n';
import { getLevel2Stop, type Level2StopId } from '../game/systems/level2Data';
import { LEVEL2_TOTAL_STOPS } from '../game/systems/level2Engine';

interface Level2DecisionCardProps {
  locale: Locale;
  mode: 'decision' | 'feedback_wrong';
  activeStop?: Level2HudSnapshot['activeStop'];
  wrongFeedback?: GameEventMap['level2-feedback'] | null;
  energy: number;
  onChoose: (stopId: Level2StopId, choiceIndex: 0 | 1) => void;
  onContinue: () => void;
}

export function Level2DecisionCard({
  locale,
  mode,
  activeStop,
  wrongFeedback,
  energy,
  onChoose,
  onContinue,
}: Level2DecisionCardProps) {
  const choice0Ref = useRef<HTMLButtonElement | null>(null);
  const choice1Ref = useRef<HTMLButtonElement | null>(null);
  const continueRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (mode === 'decision') {
      choice0Ref.current?.focus();
    } else {
      continueRef.current?.focus();
    }
  }, [mode, activeStop?.stopId, wrongFeedback?.stopId]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.altKey || event.metaKey) {
        return;
      }

      if (mode === 'decision' && activeStop) {
        if (event.key === '1') {
          event.preventDefault();
          onChoose(activeStop.stopId, 0);
        } else if (event.key === '2') {
          event.preventDefault();
          onChoose(activeStop.stopId, 1);
        } else if (event.key === 'ArrowLeft') {
          event.preventDefault();
          choice0Ref.current?.focus();
        } else if (event.key === 'ArrowRight') {
          event.preventDefault();
          choice1Ref.current?.focus();
        }
        return;
      }

      if (mode === 'feedback_wrong' && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault();
        onContinue();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mode, activeStop, onChoose, onContinue]);

  if (mode === 'feedback_wrong' && wrongFeedback) {
    return (
      <div
        className="modal-backdrop l2-decision-backdrop"
        role="dialog"
        aria-modal="true"
        aria-labelledby="l2-ecotip-title"
        data-testid="l2-ecotip-modal"
      >
        <div className="modal-card l2-decision-card l2-decision-card--wrong">
          <div className="l2-decision-header">
            <span className="l2-stop-badge l2-stop-badge--wrong">
              💡 {t('level2.feedback.wrongBadge', { energy: Math.round(energy) }, locale)}
            </span>
          </div>
          <h2 id="l2-ecotip-title" className="modal-title l2-decision-title">
            {t('level2.feedback.wrongTitle', undefined, locale)}
          </h2>
          <p className="l2-ecotip-text" aria-live="polite" data-testid="l2-ecotip-text">
            {t(wrongFeedback.tipKey, undefined, locale)}
          </p>
          <div className="modal-actions modal-actions--row">
            <button
              ref={continueRef}
              type="button"
              className="primary-cta-btn"
              onClick={onContinue}
              data-testid="l2-keep-racing"
            >
              {t('level2.feedback.keepRacing', undefined, locale)}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (mode !== 'decision' || !activeStop) {
    return null;
  }

  const stopDef = getLevel2Stop(activeStop.stopId);
  const settingLabel = t(stopDef.settingKey, undefined, locale);

  return (
    <div
      className="modal-backdrop l2-decision-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="l2-decision-prompt"
      data-testid="l2-decision-card"
    >
      <div className="modal-card l2-decision-card">
        <div className="l2-decision-header">
          <span className="l2-stop-badge">
            {t(
              'level2.decision.stopBadge',
              {
                order: stopDef.order,
                total: LEVEL2_TOTAL_STOPS,
                setting: settingLabel,
              },
              locale,
            )}
          </span>
        </div>

        <h2 id="l2-decision-prompt" className="l2-decision-prompt">
          {t(stopDef.promptKey, undefined, locale)}
        </h2>

        <div className="l2-choices-grid">
          {activeStop.choices.map((choice, index) => {
            const choiceIdx = index as 0 | 1;
            return (
              <button
                key={choice.id}
                ref={choiceIdx === 0 ? choice0Ref : choice1Ref}
                type="button"
                className="l2-choice-btn"
                onClick={() => onChoose(activeStop.stopId, choiceIdx)}
                data-testid={`l2-choice-${choiceIdx}`}
                data-choice-kind={choice.id}
              >
                <span className="l2-choice-key" aria-hidden="true">
                  {choiceIdx + 1}
                </span>
                <span className="l2-choice-icon" aria-hidden="true">
                  {choice.icon}
                </span>
                <span className="l2-choice-label">
                  {t(choice.labelKey, undefined, locale)}
                </span>
              </button>
            );
          })}
        </div>

        <p className="l2-decision-hint">{t('level2.decision.keyHint', undefined, locale)}</p>
      </div>
    </div>
  );
}
