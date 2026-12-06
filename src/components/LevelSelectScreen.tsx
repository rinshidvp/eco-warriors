import { t, type Locale } from '../game/systems/i18n';
import {
  LEVELS_CATALOG,
  areAllLevelsCompleted,
  isLevelUnlocked,
  type PlayableLevelId,
  type PlayerProgressV1,
} from '../game/systems/progress';

interface LevelSelectScreenProps {
  locale: Locale;
  progress: PlayerProgressV1;
  unlockAll: boolean;
  onSelectLevel: (levelId: PlayableLevelId) => void;
  onBackHome: () => void;
  onToggleMute: () => void;
}

function renderStars(count: number): string {
  return '★'.repeat(count) + '☆'.repeat(Math.max(0, 3 - count));
}

export function LevelSelectScreen({
  locale,
  progress,
  unlockAll,
  onSelectLevel,
  onBackHome,
  onToggleMute,
}: LevelSelectScreenProps) {
  return (
    <section
      className="screen-overlay level-select-screen"
      aria-label={t('levelSelect.title', undefined, locale)}
    >
      <header className="level-select-header">
        <button
          type="button"
          className="icon-pill-btn"
          onClick={onBackHome}
          data-testid="level-select-back"
        >
          ← {t('levelSelect.back', undefined, locale)}
        </button>
        <h2 className="level-select-title">{t('levelSelect.title', undefined, locale)}</h2>
        <button
          type="button"
          className="icon-pill-btn"
          onClick={onToggleMute}
          aria-pressed={progress.soundMuted}
          aria-label={t(progress.soundMuted ? 'audio.unmute' : 'audio.mute', undefined, locale)}
          data-testid="level-select-mute"
        >
          <span aria-hidden="true">{progress.soundMuted ? '🔇' : '🔊'}</span>
        </button>
      </header>

      {areAllLevelsCompleted(progress) && (
        <div
          className="all-five-select-banner"
          role="status"
          data-testid="level-select-all-five-banner"
        >
          <span aria-hidden="true">🏆</span>
          <span>{t('levelSelect.allFiveBanner', undefined, locale)}</span>
        </div>
      )}

      <div className="level-cards-grid" data-testid="level-cards-grid">
        {LEVELS_CATALOG.map((level) => {
          const saved = progress.levels[level.id];
          const isUnlocked = isLevelUnlocked(level.id, progress, unlockAll);
          const lockedCopyKey =
            level.id === 2
              ? 'levelSelect.completePrev'
              : level.id === 3
                ? 'levelSelect.completeLevel2'
                : level.id === 4
                  ? 'levelSelect.completeLevel3'
                  : 'levelSelect.completeLevel4';

          return (
            <article
              key={level.id}
              className={`level-card ${isUnlocked ? 'level-card--unlocked' : 'level-card--locked'}`}
              data-testid={`level-card-${level.id}`}
            >
              <div className="level-card-top">
                <span className="level-number">L{level.id}</span>
                {isUnlocked && saved?.completed ? (
                  <span className="level-completed-badge">
                    {saved.badgeEarned
                      ? level.id === 5
                        ? `🌿 ${t('levelSelect.hksChampionBadge', undefined, locale)}`
                        : `🦸 ${t('levelSelect.superHeroBadge', undefined, locale)}`
                      : t('levelSelect.completed', undefined, locale)}
                  </span>
                ) : !isUnlocked ? (
                  <span className="level-locked-badge" aria-hidden="true">
                    🔒
                  </span>
                ) : null}
              </div>

              <h3 className="level-card-title">{t(level.titleKey, undefined, locale)}</h3>
              <p className="level-card-subtitle">{t(level.subtitleKey, undefined, locale)}</p>

              {isUnlocked ? (
                <div className="level-card-footer">
                  <div className="level-stats">
                    <span
                      className="level-stars"
                      aria-label={t('complete.starsAria', { stars: saved?.bestStars ?? 0 }, locale)}
                    >
                      {renderStars(saved?.bestStars ?? 0)}
                    </span>
                    <span className="level-best-score">
                      {saved
                        ? t('levelSelect.bestScore', { score: saved.bestScore }, locale)
                        : t('levelSelect.notPlayed', undefined, locale)}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="primary-cta-btn primary-cta-btn--sm"
                    onClick={() => onSelectLevel(level.id as PlayableLevelId)}
                    data-testid={`play-level-${level.id}`}
                  >
                    {t('levelSelect.playLevel', { id: level.id }, locale)}
                  </button>
                </div>
              ) : (
                <div className="level-card-footer">
                  <button
                    type="button"
                    className="locked-cta-btn"
                    disabled
                    data-testid={`locked-level-${level.id}`}
                  >
                    {t(lockedCopyKey, undefined, locale)}
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
