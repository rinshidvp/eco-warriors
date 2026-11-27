import type { GameEventMap } from '../game/EventBus';
import { t, type Locale } from '../game/systems/i18n';
import { WASTE_ITEMS } from '../game/systems/wasteData';

interface CompletionModalProps {
  locale: Locale;
  result: GameEventMap['level1-complete'];
  bestScore: number;
  onReplay: () => void;
  onLevelSelect: () => void;
}

export function CompletionModal({
  locale,
  result,
  bestScore,
  onReplay,
  onLevelSelect,
}: CompletionModalProps) {
  const titleKey = result.won
    ? 'complete.winTitle'
    : result.reason === 'timeout'
      ? 'complete.loseTimeoutTitle'
      : 'complete.loseLivesTitle';

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={t(titleKey, undefined, locale)}
      data-testid="completion-modal"
    >
      <div className={`modal-card ${result.won ? 'modal-card--win' : 'modal-card--loss'}`}>
        <h2 className="modal-title">{t(titleKey, undefined, locale)}</h2>

        {result.won ? (
          <div
            className="completion-stars"
            aria-label={t('complete.starsAria', { stars: result.stars }, locale)}
            data-testid="completion-stars"
          >
            {'★'.repeat(result.stars)}
            {'☆'.repeat(Math.max(0, 3 - result.stars))}
          </div>
        ) : (
          <p className="modal-subtitle">{t('complete.loseEncourage', undefined, locale)}</p>
        )}

        <div className="completion-stats">
          <div className="stat-box">
            <span className="stat-label">{t('complete.finalScore', undefined, locale)}</span>
            <strong className="stat-value">{result.score}</strong>
          </div>
          {result.won ? (
            <>
              <div className="stat-box">
                <span className="stat-label">{t('complete.bestScore', undefined, locale)}</span>
                <strong className="stat-value">{Math.max(bestScore, result.score)}</strong>
              </div>
              <div className="stat-box">
                <span className="stat-label">{t('complete.timeLeft', undefined, locale)}</span>
                <strong className="stat-value">
                  {t('complete.secondsShort', { seconds: result.timeRemaining }, locale)}
                </strong>
              </div>
            </>
          ) : (
            <div className="stat-box">
              <span className="stat-label">{t('complete.sortedCount', undefined, locale)}</span>
              <strong className="stat-value">
                {t(
                  'complete.sortedRatio',
                  { count: result.sortedCount, total: WASTE_ITEMS.length },
                  locale,
                )}
              </strong>
            </div>
          )}
        </div>

        <div className="eco-fact-box">
          <strong className="eco-fact-title">{t('complete.ecoFactTitle', undefined, locale)}</strong>
          <p className="eco-fact-text">{t('complete.ecoFact', undefined, locale)}</p>
        </div>

        <div className="modal-actions modal-actions--row">
          <button
            type="button"
            className="primary-cta-btn"
            onClick={onReplay}
            data-testid="completion-replay"
          >
            {t(result.won ? 'complete.playAgain' : 'complete.tryAgain', undefined, locale)}
          </button>
          <button
            type="button"
            className="secondary-cta-btn"
            onClick={onLevelSelect}
            data-testid="completion-level-select"
          >
            {t('complete.levelSelect', undefined, locale)}
          </button>
        </div>
      </div>
    </div>
  );
}
