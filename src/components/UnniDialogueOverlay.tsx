import { t, type Locale, type TranslationKey } from '../game/systems/i18n';

export interface UnniToastFeedback {
  kind: 'correct' | 'wrong';
  messageKey: TranslationKey;
  badgeText: string;
}

interface UnniDialogueOverlayProps {
  locale: Locale;
  feedback: UnniToastFeedback;
}

export function UnniDialogueOverlay({ locale, feedback }: UnniDialogueOverlayProps) {
  const isCorrect = feedback.kind === 'correct';

  return (
    <aside
      className={`unni-toast ${isCorrect ? 'unni-toast--correct' : 'unni-toast--wrong'}`}
      role="status"
      aria-live="polite"
      data-testid="unni-dialogue"
    >
      <span className="unni-toast-delta">{feedback.badgeText}</span>
      <p className="unni-toast-text">{t(feedback.messageKey, undefined, locale)}</p>
    </aside>
  );
}
