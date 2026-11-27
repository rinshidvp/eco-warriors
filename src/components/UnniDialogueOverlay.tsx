import type { GameEventMap } from '../game/EventBus';
import { t, type Locale } from '../game/systems/i18n';

interface UnniDialogueOverlayProps {
  locale: Locale;
  feedback: GameEventMap['level1-feedback'];
}

export function UnniDialogueOverlay({ locale, feedback }: UnniDialogueOverlayProps) {
  const isCorrect = feedback.kind === 'correct';
  const deltaLabel =
    feedback.pointsDelta > 0
      ? `+${feedback.pointsDelta}`
      : feedback.pointsDelta < 0
        ? `${feedback.pointsDelta}`
        : '0';

  return (
    <aside
      className={`unni-toast ${isCorrect ? 'unni-toast--correct' : 'unni-toast--wrong'}`}
      role="status"
      aria-live="polite"
      data-testid="unni-dialogue"
    >
      <span className="unni-toast-delta">{deltaLabel}</span>
      <p className="unni-toast-text">{t(feedback.messageKey, undefined, locale)}</p>
    </aside>
  );
}
