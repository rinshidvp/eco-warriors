import type { GameEventMap } from '../game/EventBus';
import { t, type Locale, type TranslationKey } from '../game/systems/i18n';
import { WASTE_ITEMS } from '../game/systems/wasteData';

export type CompletionSummary =
  | ({ levelId: 1 } & GameEventMap['level1-complete'])
  | ({ levelId: 2 } & GameEventMap['level2-complete'])
  | ({ levelId: 3 } & GameEventMap['level3-complete'])
  | ({ levelId: 4 } & GameEventMap['level4-complete'])
  | ({ levelId: 5 } & GameEventMap['level5-complete']);

interface CompletionModalProps {
  locale: Locale;
  result: CompletionSummary;
  bestScore: number;
  allFiveCompleted?: boolean;
  onReplay: () => void;
  onLevelSelect: () => void;
  onNextLevel?: () => void;
}

export function CompletionModal({
  locale,
  result,
  bestScore,
  allFiveCompleted = false,
  onReplay,
  onLevelSelect,
  onNextLevel,
}: CompletionModalProps) {
  const titleKey: TranslationKey =
    result.levelId === 1
      ? result.won
        ? 'complete.winTitle'
        : result.reason === 'timeout'
          ? 'complete.loseTimeoutTitle'
          : 'complete.loseLivesTitle'
      : result.levelId === 2
        ? result.won
          ? 'level2.complete.winTitle'
          : 'level2.complete.loseTitle'
        : result.levelId === 3
          ? 'level3.complete.winTitle'
          : result.levelId === 4
            ? result.won
              ? 'level4.complete.winTitle'
              : 'level4.complete.loseTitle'
            : result.won
              ? 'level5.complete.winTitle'
              : 'level5.complete.loseTitle';

  const subtitleKey: TranslationKey | null =
    result.levelId === 1
      ? result.won
        ? null
        : 'complete.loseEncourage'
      : result.levelId === 2
        ? result.won
          ? 'level2.complete.winSubtitle'
          : 'level2.complete.loseSubtitle'
        : result.levelId === 3
          ? 'level3.complete.winSubtitle'
          : result.levelId === 4
            ? result.won
              ? 'level4.complete.winSubtitle'
              : 'level4.complete.loseSubtitle'
            : result.won
              ? 'level5.complete.winSubtitle'
              : 'level5.complete.loseSubtitle';

  const ecoFactKey: TranslationKey =
    result.levelId === 1
      ? 'complete.ecoFact'
      : result.levelId === 2
        ? 'level2.complete.ecoFact'
        : result.levelId === 3
          ? 'level3.complete.ecoFact'
          : result.levelId === 4
            ? 'level4.complete.ecoFact'
            : 'level5.complete.ecoFact';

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

        {result.levelId === 4 && result.won && result.superHeroBadge && (
          <div className="l4-superhero-banner" data-testid="completion-superhero-badge">
            <span aria-hidden="true">🦸</span>
            <span>{t('level4.complete.superHeroBadge', undefined, locale)}</span>
          </div>
        )}

        {result.levelId === 5 && result.won && result.hksBadge && (
          <div className="l5-hks-banner" data-testid="completion-hks-badge">
            <span aria-hidden="true">🌿</span>
            <span>{t('level5.complete.hksBadge', undefined, locale)}</span>
          </div>
        )}

        {result.won && allFiveCompleted && (
          <div
            className="all-five-celebration-banner"
            role="status"
            data-testid="all-five-celebration"
          >
            <strong className="all-five-title">
              🏆 {t('complete.allFiveTitle', undefined, locale)}
            </strong>
            <p className="all-five-subtitle">
              {t('complete.allFiveSubtitle', undefined, locale)}
            </p>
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
          ) : result.levelId === 2 ? (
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
          ) : result.levelId === 3 ? (
            <>
              <div className="stat-box">
                <span className="stat-label">
                  {t('level3.complete.scenesCleared', undefined, locale)}
                </span>
                <strong className="stat-value">
                  {t('complete.sortedRatio', { count: result.scenesCleared, total: 3 }, locale)}
                </strong>
              </div>
              <div className="stat-box">
                <span className="stat-label">{t('complete.bestScore', undefined, locale)}</span>
                <strong className="stat-value">{Math.max(bestScore, result.score)}</strong>
              </div>
            </>
          ) : result.levelId === 4 ? (
            <>
              <div className="stat-box">
                <span className="stat-label">
                  {t('level4.complete.roomsCleaned', undefined, locale)}
                </span>
                <strong className="stat-value">
                  {t(
                    'complete.sortedRatio',
                    { count: result.roomsCleared, total: result.totalRooms },
                    locale,
                  )}
                </strong>
              </div>
              <div className="stat-box">
                <span className="stat-label">
                  {result.won
                    ? t('complete.timeLeft', undefined, locale)
                    : t('complete.sortedCount', undefined, locale)}
                </span>
                <strong className="stat-value">
                  {result.won
                    ? t('complete.secondsShort', { seconds: result.timeRemaining }, locale)
                    : t(
                        'complete.sortedRatio',
                        { count: result.sortedCount, total: result.totalItems },
                        locale,
                      )}
                </strong>
              </div>
            </>
          ) : (
            <>
              <div className="stat-box">
                <span className="stat-label">
                  {t('level5.complete.wavesCleared', undefined, locale)}
                </span>
                <strong className="stat-value">
                  {t(
                    'complete.sortedRatio',
                    { count: result.wavesCleared, total: result.totalWaves },
                    locale,
                  )}
                </strong>
              </div>
              <div className="stat-box">
                <span className="stat-label">
                  {result.won
                    ? t('complete.bestScore', undefined, locale)
                    : t('level5.complete.villageCleaned', undefined, locale)}
                </span>
                <strong className="stat-value">
                  {result.won
                    ? Math.max(bestScore, result.score)
                    : `${Math.round(result.villageCleanRatio * 100)}%`}
                </strong>
              </div>
            </>
          )}
        </div>

        <div className="eco-fact-box">
          <strong className="eco-fact-title">{t('complete.ecoFactTitle', undefined, locale)}</strong>
          <p className="eco-fact-text">{t(ecoFactKey, undefined, locale)}</p>
        </div>

        {result.levelId === 3 && result.won && onNextLevel && (
          <div className="l3-next-level-banner">
            <button
              type="button"
              className="primary-cta-btn l4-next-level-btn"
              onClick={onNextLevel}
              data-testid="completion-next-level-4"
            >
              {t('level3.complete.nextLevelUnlocked', undefined, locale)}
            </button>
          </div>
        )}

        {result.levelId === 4 && result.won && onNextLevel && (
          <div className="l3-next-level-banner">
            <button
              type="button"
              className="primary-cta-btn l4-next-level-btn"
              onClick={onNextLevel}
              data-testid="completion-next-level-5"
            >
              {t('level4.complete.nextLevelUnlocked', undefined, locale)}
            </button>
          </div>
        )}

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
