import { t, type Locale } from '../game/systems/i18n';
import { useInstallPrompt } from '../hooks/useInstallPrompt';

interface HomeScreenProps {
  locale: Locale;
  soundMuted: boolean;
  onPlay: () => void;
  onToggleMute: () => void;
}

export function HomeScreen({
  locale,
  soundMuted,
  onPlay,
  onToggleMute,
}: HomeScreenProps) {
  const { canInstall, promptInstall } = useInstallPrompt();

  return (
    <section className="screen-overlay home-screen" aria-label={t('app.title', undefined, locale)}>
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

      <div className="home-card">
        <span className="eco-badge">{t('app.tagline', undefined, locale)}</span>
        <h1 className="home-title">{t('app.title', undefined, locale)}</h1>
        <p className="home-greeting">{t('home.greeting', undefined, locale)}</p>
        <button
          type="button"
          className="primary-cta-btn"
          onClick={onPlay}
          data-testid="home-play"
        >
          {t('home.play', undefined, locale)}
        </button>
      </div>

      <footer className="home-disclaimer">{t('home.disclaimer', undefined, locale)}</footer>
    </section>
  );
}
