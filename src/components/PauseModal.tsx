import { t, type Locale } from '../game/systems/i18n';

interface PauseModalProps {
  locale: Locale;
  onResume: () => void;
  onRestart: () => void;
  onLevelSelect: () => void;
}

export function PauseModal({
  locale,
  onResume,
  onRestart,
  onLevelSelect,
}: PauseModalProps) {
  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={t('pause.title', undefined, locale)}
      data-testid="pause-modal"
    >
      <div className="modal-card">
        <h2 className="modal-title">{t('pause.title', undefined, locale)}</h2>
        <p className="modal-subtitle">{t('pause.subtitle', undefined, locale)}</p>
        <div className="modal-actions">
          <button
            type="button"
            className="primary-cta-btn"
            onClick={onResume}
            data-testid="pause-resume"
          >
            {t('pause.resume', undefined, locale)}
          </button>
          <button
            type="button"
            className="secondary-cta-btn"
            onClick={onRestart}
            data-testid="pause-restart"
          >
            {t('pause.restart', undefined, locale)}
          </button>
          <button
            type="button"
            className="ghost-cta-btn"
            onClick={onLevelSelect}
            data-testid="pause-level-select"
          >
            {t('pause.levelSelect', undefined, locale)}
          </button>
        </div>
      </div>
    </div>
  );
}
