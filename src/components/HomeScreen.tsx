import { useEffect, useState } from 'react';
import { t, type Locale } from '../game/systems/i18n';
import { useInstallPrompt } from '../hooks/useInstallPrompt';

interface HomeScreenProps {
  locale: Locale;
  soundMuted: boolean;
  onPlay: () => void;
  onToggleMute: () => void;
}

const TKMCE_LOGO_SRC = '/assets/branding/tkmce-logo.png';

export function HomeScreen({
  locale,
  soundMuted,
  onPlay,
  onToggleMute,
}: HomeScreenProps) {
  const { canInstall, promptInstall } = useInstallPrompt();
  const [creditsOpen, setCreditsOpen] = useState(false);

  useEffect(() => {
    if (!creditsOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setCreditsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [creditsOpen]);

  return (
    <section className="screen-overlay home-screen" aria-label={t('app.title', undefined, locale)}>
      <header className="home-header">
        <button
          type="button"
          className="tkmce-badge"
          onClick={() => setCreditsOpen(true)}
          aria-label={t('credits.openLabel', undefined, locale)}
          aria-haspopup="dialog"
          aria-expanded={creditsOpen}
          data-testid="home-tkmce-badge"
        >
          <span className="tkmce-medallion" aria-hidden="true">
            <img
              src={TKMCE_LOGO_SRC}
              alt=""
              className="tkmce-medallion-img"
              width={32}
              height={32}
              decoding="async"
            />
          </span>
          <span className="tkmce-badge-copy">
            <span className="tkmce-badge-eyebrow">{t('credits.developedBy', undefined, locale)}</span>
            <span className="tkmce-badge-title">
              {t('credits.departmentShort', undefined, locale)}
            </span>
          </span>
        </button>

        <div className="screen-top-actions">
          {canInstall && (
            <button
              type="button"
              className="icon-pill-btn"
              onClick={() => void promptInstall()}
              data-testid="home-install"
            >
              <span aria-hidden="true">📲</span>
              <span>{t('home.install', undefined, locale)}</span>
            </button>
          )}

          <button
            type="button"
            className="icon-pill-btn"
            onClick={onToggleMute}
            aria-pressed={soundMuted}
            aria-label={t(soundMuted ? 'audio.unmute' : 'audio.mute', undefined, locale)}
            data-testid="home-mute"
          >
            <span aria-hidden="true">{soundMuted ? '🔇' : '🔊'}</span>
            <span>{t(soundMuted ? 'audio.soundOff' : 'audio.soundOn', undefined, locale)}</span>
          </button>
        </div>
      </header>

      <div className="home-card">
        <span className="eco-badge">
          <span className="eco-badge-icon" aria-hidden="true">
            🌿
          </span>
          <span>{t('app.tagline', undefined, locale)}</span>
        </span>
        <h1 className="home-title">{t('app.title', undefined, locale)}</h1>
        <p className="home-greeting">{t('home.greeting', undefined, locale)}</p>
        <button
          type="button"
          className="primary-cta-btn primary-cta-btn--hero"
          onClick={onPlay}
          data-testid="home-play"
        >
          <span className="play-icon" aria-hidden="true">
            ▶
          </span>
          <span>{t('home.play', undefined, locale)}</span>
        </button>
      </div>

      <footer className="home-disclaimer">{t('home.disclaimer', undefined, locale)}</footer>

      {creditsOpen && (
        <div
          className="modal-backdrop"
          onClick={() => setCreditsOpen(false)}
          data-testid="credits-backdrop"
        >
          <div
            className="modal-card credits-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="credits-modal-title"
            data-testid="credits-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="credits-seal-wrap">
              <img
                src={TKMCE_LOGO_SRC}
                alt={t('credits.logoAlt', undefined, locale)}
                className="credits-seal-img"
                width={76}
                height={76}
                decoding="async"
              />
            </div>
            <span className="eco-badge credits-eyebrow">
              {t('credits.developedBy', undefined, locale)}
            </span>
            <h2 id="credits-modal-title" className="modal-title credits-title">
              {t('credits.departmentFull', undefined, locale)}
            </h2>
            <p className="credits-college">{t('credits.collegeFull', undefined, locale)}</p>
            <p className="credits-mission">{t('credits.mission', undefined, locale)}</p>
            <div className="modal-actions modal-actions--row">
              <button
                type="button"
                className="primary-cta-btn primary-cta-btn--sm"
                onClick={() => setCreditsOpen(false)}
                data-testid="credits-close"
              >
                {t('credits.close', undefined, locale)}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
