import type { GameEventMap } from '../game/EventBus';
import { t, type Locale, type TranslationKey } from '../game/systems/i18n';
import { WASTE_ITEMS } from '../game/systems/wasteData';

export type CompletionSummary =
  | ({ levelId: 1 } & GameEventMap['level1-complete'])
  | ({ levelId: 2 } & GameEventMap['level2-complete']);

interface CompletionModalProps {
  locale: Locale;
  result: CompletionSummary;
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
  const titleKey: TranslationKey =
    result.levelId === 1
      ? result.won
        ? 'complete.winTitle'
        : result.reason === 'timeout'
          ? 'complete.loseTimeoutTitle'
          : 'complete.loseLivesTitle'
      : result.won
        ? 'level2.complete.winTitle'
        : 'level2.complete.loseTitle';

  const subtitleKey: TranslationKey | null =
    result.levelId === 1
      ? result.won
        ? null
        : 'complete.loseEncourage'
      : result.won
        ? 'level2.complete.winSubtitle'
        : 'level2.complete.loseSubtitle';

  const ecoFactKey: TranslationKey =
    result.levelId === 1 ? 'complete.ecoFact' : 'level2.complete.ecoFact';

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

        {result.won && (
          <div
            className="completion-stars"
            aria-label={t('complete.starsAria', { stars: result.stars }, locale)}
            data-testid="completion-stars"
          >
            {'★'.repeat(result.stars)}
            {'☆'.repeat(Math.max(0, 3 - result.stars))}
          </div>
        )}

        {subtitleKey && <p className="modal-subtitle">{t(subtitleKey, undefined, locale)}</p>}

        <div className="completion-stats">
          <div className="stat-box">
            <span className="stat-label">{t('complete.finalScore', undefined, locale)}</span>
            <strong className="stat-value">{result.score}</strong>
          </div>

          {result.levelId === 1 ? (
            result.won ? (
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
            )
          ) : (
            <>
              <div className="stat-box">
                <span className="stat-label">
                  {t('level2.complete.stopsMastered', undefined, locale)}
                </span>
                <strong className="stat-value">
                  {t(
                    'complete.sortedRatio',
                    { count: result.correctCount, total: result.totalStops },
                    locale,
                  )}
                </strong>
              </div>
              <div className="stat-box">
                <span className="stat-label">
                  {result.won
                    ? t('complete.bestScore', undefined, locale)
                    : t('level2.complete.finalEnergy', undefined, locale)}
                </span>
                <strong className="stat-value">
                  {result.won
                    ? Math.max(bestScore, result.score)
                    : t(
                        'level2.complete.energyPercent',
                        { percent: Math.round(result.finalEnergy) },
                        locale,
                      )}
                </strong>
              </div>
            </>
          )}
        </div>

        <div className="eco-fact-box">
          <strong className="eco-fact-title">{t('complete.ecoFactTitle', undefined, locale)}</strong>
          <p className="eco-fact-text">{t(ecoFactKey, undefined, locale)}</p>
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
