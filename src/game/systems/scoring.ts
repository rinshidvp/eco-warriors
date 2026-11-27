export const SCORE_CORRECT_DELTA = 10;
export const SCORE_WRONG_DELTA = -5;
export const MAX_LEVEL1_SCORE = 100;

export type StarRating = 0 | 1 | 2 | 3;

export function applyScoreDelta(
  currentScore: number,
  isCorrect: boolean,
): { nextScore: number; pointsDelta: number } {
  const safeCurrent = Math.max(0, Math.floor(currentScore));
  const rawNext = isCorrect
    ? safeCurrent + SCORE_CORRECT_DELTA
    : Math.max(0, safeCurrent + SCORE_WRONG_DELTA);

  return {
    nextScore: rawNext,
    pointsDelta: rawNext - safeCurrent,
  };
}

export function calculateStars(params: {
  won: boolean;
  lives: number;
  score: number;
}): StarRating {
  if (!params.won) {
    return 0;
  }
  if (params.lives === 3 && params.score >= 80) {
    return 3;
  }
  if (params.lives >= 2 || params.score >= 60) {
    return 2;
  }
  if (params.lives >= 1) {
    return 1;
  }
  return 0;
}
