import { describe, expect, it } from 'vitest';
import {
  MAX_LEVEL1_SCORE,
  SCORE_CORRECT_DELTA,
  SCORE_WRONG_DELTA,
  applyScoreDelta,
  calculateStars,
} from '../scoring';

describe('scoring', () => {
  it('exports expected Level 1 scoring constants', () => {
    expect(SCORE_CORRECT_DELTA).toBe(10);
    expect(SCORE_WRONG_DELTA).toBe(-5);
    expect(MAX_LEVEL1_SCORE).toBe(100);
  });

  it('adds +10 on correct sort', () => {
    expect(applyScoreDelta(0, true)).toEqual({ nextScore: 10, pointsDelta: 10 });
    expect(applyScoreDelta(45, true)).toEqual({ nextScore: 55, pointsDelta: 10 });
  });

  it('subtracts -5 on wrong sort and clamps at 0 with accurate pointsDelta', () => {
    expect(applyScoreDelta(20, false)).toEqual({ nextScore: 15, pointsDelta: -5 });
    expect(applyScoreDelta(3, false)).toEqual({ nextScore: 0, pointsDelta: -3 });
    expect(applyScoreDelta(0, false)).toEqual({ nextScore: 0, pointsDelta: 0 });
  });

  it('calculates star ratings across all win/loss boundaries', () => {
    expect(calculateStars({ won: false, lives: 3, score: 100 })).toBe(0);
    expect(calculateStars({ won: false, lives: 0, score: 50 })).toBe(0);

    expect(calculateStars({ won: true, lives: 3, score: 100 })).toBe(3);
    expect(calculateStars({ won: true, lives: 3, score: 80 })).toBe(3);
    expect(calculateStars({ won: true, lives: 3, score: 79 })).toBe(2);

    expect(calculateStars({ won: true, lives: 2, score: 95 })).toBe(2);
    expect(calculateStars({ won: true, lives: 2, score: 40 })).toBe(2);
    expect(calculateStars({ won: true, lives: 1, score: 60 })).toBe(2);

    expect(calculateStars({ won: true, lives: 1, score: 55 })).toBe(1);
    expect(calculateStars({ won: true, lives: 1, score: 0 })).toBe(1);
  });
});
