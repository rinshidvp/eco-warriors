import { expect, test } from '@playwright/test';

const PRECOMPLETED_1_TO_4 = {
  version: 1,
  locale: 'en',
  soundMuted: false,
  levels: {
    1: { completed: true, bestScore: 100, bestStars: 3 },
    2: { completed: true, bestScore: 105, bestStars: 3 },
    3: { completed: true, bestScore: 140, bestStars: 3 },
    4: { completed: true, bestScore: 225, bestStars: 3, badgeEarned: true },
  },
};

test.describe('Eco Warriors Level 5: Plastic Monster mobile flow', () => {
  test('unlocks after Level 4, plays all 3 waves with mistakes & recovery, keyboard/touch, saved progress, all-five celebration without blocking replay, and mobile accessibility', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });
    page.on('pageerror', (err) => {
      consoleErrors.push(err.message);
    });

    await page.setViewportSize({ width: 844, height: 390 });

    // Seed Levels 1–4 as completed so Level 5 unlocks naturally (without ?unlockAll=1)
    await page.addInitScript((saved) => {
      window.localStorage.setItem('eco_warriors_progress_v1', JSON.stringify(saved));
    }, PRECOMPLETED_1_TO_4);

    await page.goto('/');
    await page.getByTestId('home-play').click();
    await expect(page.getByTestId('play-level-5')).toBeVisible();
    await expect(page.getByTestId('play-level-5')).toBeEnabled();

    // Enter Level 5
    await page.getByTestId('play-level-5').click();
    await expect(page.getByTestId('l5-hud')).toBeVisible();
    await expect(page.getByTestId('l5-hud-wave')).toContainText('Wave 1 / 3');
    await expect(page.getByTestId('l5-hud-wave')).toContainText('Market Lane');
    await expect(page.getByTestId('l5-hud-monster')).toHaveAttribute('role', 'progressbar');
    await expect(page.getByTestId('l5-hud-monster')).toHaveAttribute('aria-valuenow', '72');
    await expect(page.getByTestId('l5-hud-power')).toHaveAttribute('role', 'progressbar');
    await expect(page.getByTestId('l5-hud-power')).toHaveAttribute('aria-valuenow', '0');
    await expect(page.getByTestId('l5-hud-clean')).toContainText('Village 0% Clean');
    await expect(page.getByTestId('l5-wave-wave1')).toBeVisible();

    // Verify mobile touch target height >= 44px on action buttons
    const actionBox = await page.getByTestId('l5-action-reduce_refuse').boundingBox();
    expect(actionBox?.height ?? 0).toBeGreaterThanOrEqual(44);

    // Pause via Escape and Resume
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('pause-modal')).toBeVisible();
    await page.getByTestId('pause-resume').click();
    await expect(page.getByTestId('pause-modal')).toBeHidden();

    // Wave 1 Item 1: Wrong choice strengthens monster (72 -> 86) and shows specific feedback
    await page.getByTestId('l5-item-carry_bag_offer').click();
    await page.getByTestId('l5-action-biodegradable').click();
    await expect(page.getByTestId('l5-feedback')).toHaveAttribute('data-feedback-kind', 'wrong');
    await expect(page.getByTestId('l5-hud-monster')).toHaveAttribute('aria-valuenow', '86');
    await expect(page.getByTestId('l5-item-carry_bag_offer')).toBeVisible();

    // Request Eco Hint via keyboard 'H'
    await page.keyboard.press('h');
    await expect(page.getByTestId('l5-feedback')).toHaveAttribute('data-feedback-kind', 'help');

    // Recover via keyboard '1' (Reduce / Refuse) -> monster shrinks (86 -> 68) & power charges
    await page.keyboard.press('1');
    await expect(page.getByTestId('l5-feedback')).toHaveAttribute('data-feedback-kind', 'correct');
    await expect(page.getByTestId('l5-hud-monster')).toHaveAttribute('aria-valuenow', '68');
    await expect(page.getByTestId('l5-hud-power')).toHaveAttribute('aria-valuenow', '34');
    await expect(page.getByTestId('l5-wave-count')).toContainText('1 / 3 handled');

    // Finish Wave 1: rinsed_pet_bottles -> Clean Dry Plastic, glass_pickle_jar -> Reuse / Refill
    await page.getByTestId('l5-item-rinsed_pet_bottles').click();
    await page.getByTestId('l5-action-clean_dry_plastic').click();
    await page.getByTestId('l5-item-glass_pickle_jar').click();
    await page.getByTestId('l5-action-reuse_refill').click();

    // Wave 2: Canal & School Road
    await expect(page.getByTestId('l5-hud-wave')).toContainText('Wave 2 / 3');
    await expect(page.getByTestId('l5-wave-wave2')).toBeVisible();

    await page.getByTestId('l5-item-dried_milk_packet').click();
    await page.getByTestId('l5-action-clean_dry_plastic').click();
    await page.getByTestId('l5-item-banana_leaf_scraps').click();
    await page.keyboard.press('4'); // Biodegradable via keyboard
    await page.getByTestId('l5-item-steel_flask_refill').click();
    await page.getByTestId('l5-action-reuse_refill').click();

    // Wave 3: Ward Mini-MCF Surge (reduce + ask-an-adult hazardous options)
    await expect(page.getByTestId('l5-hud-wave')).toContainText('Wave 3 / 3');
    await expect(page.getByTestId('l5-wave-wave3')).toBeVisible();

    await page.getByTestId('l5-item-single_use_cutlery').click();
    await page.getByTestId('l5-action-reduce_refuse').click();
    await page.getByTestId('l5-item-cracked_cfl_bulb').click();
    await page.keyboard.press('5'); // Ask an Adult via keyboard
    await page.getByTestId('l5-item-expired_blister_pack').click();
    await page.getByTestId('l5-action-ask_adult_hazard').click();

    // Win Completion Modal shows HKS badge, stars, and non-blocking all-five celebration
    await expect(page.getByTestId('completion-modal')).toBeVisible();
    await expect(page.getByTestId('completion-stars')).toBeVisible();
    await expect(page.getByTestId('completion-hks-badge')).toBeVisible();
    await expect(page.getByTestId('all-five-celebration')).toBeVisible();
    await expect(page.getByTestId('completion-replay')).toBeEnabled();

    // Progress persisted under eco_warriors_progress_v1
    const savedProgress = await page.evaluate(() => {
      const raw = window.localStorage.getItem('eco_warriors_progress_v1');
      return raw ? JSON.parse(raw) : null;
    });
    expect(savedProgress?.levels?.[5]?.completed).toBe(true);
    expect(savedProgress?.levels?.[5]?.badgeEarned).toBe(true);
    expect(savedProgress?.levels?.[5]?.bestScore).toBeGreaterThan(0);

    // Replay works immediately without being blocked by the all-five celebration
    await page.getByTestId('completion-replay').click();
    await expect(page.getByTestId('completion-modal')).toBeHidden();
    await expect(page.getByTestId('l5-hud-wave')).toContainText('Wave 1 / 3');
    await expect(page.getByTestId('l5-hud-monster')).toHaveAttribute('aria-valuenow', '72');
    await expect(page.getByTestId('l5-hud-clean')).toContainText('Village 0% Clean');
    await expect(page.getByTestId('l5-hud-score')).toContainText('0 pts');

    // Return to Level Select -> all-five banner shown & all 5 levels remain replayable
    await page.getByTestId('l5-hud-pause').click();
    await page.getByTestId('pause-level-select').click();
    await expect(page.getByTestId('level-select-all-five-banner')).toBeVisible();
    await expect(page.getByTestId('play-level-5')).toBeEnabled();

    // Portrait orientation displays RotateOverlay
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByRole('dialog', { name: 'Rotate your phone' })).toBeVisible();

    expect(consoleErrors).toEqual([]);
  });

  test('triggers monster-overwhelmed loss on repeated mistakes and recovers cleanly via Try Again replay', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });
    page.on('pageerror', (err) => {
      consoleErrors.push(err.message);
    });

    await page.setViewportSize({ width: 844, height: 390 });
    await page.goto('/?unlockAll=1');
    await page.getByTestId('home-play').click();
    await page.getByTestId('play-level-5').click();
    await expect(page.getByTestId('l5-wave-wave1')).toBeVisible();

    // Two mistakes push Monster Strength 72 -> 86 -> 100 (loss)
    await page.getByTestId('l5-action-biodegradable').click();
    await expect(page.getByTestId('l5-hud-monster')).toHaveAttribute('aria-valuenow', '86');
    await page.getByTestId('l5-action-clean_dry_plastic').click();

    await expect(page.getByTestId('completion-modal')).toBeVisible();
    await expect(page.getByTestId('completion-modal')).toContainText('Plastic Monster Surged');
    await expect(page.getByTestId('completion-hks-badge')).toHaveCount(0);

    // Try Again resets cleanly to Wave 1 / 3
    await page.getByTestId('completion-replay').click();
    await expect(page.getByTestId('completion-modal')).toBeHidden();
    await expect(page.getByTestId('l5-hud-wave')).toContainText('Wave 1 / 3');
    await expect(page.getByTestId('l5-hud-monster')).toHaveAttribute('aria-valuenow', '72');

    expect(consoleErrors).toEqual([]);
  });

  test('supports reduced-motion preference cleanly in mobile landscape', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });
    page.on('pageerror', (err) => {
      consoleErrors.push(err.message);
    });

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 844, height: 390 });
    await page.goto('/?unlockAll=1');
    await page.getByTestId('home-play').click();
    await page.getByTestId('play-level-5').click();

    await expect(page.getByTestId('l5-wave-wave1')).toBeVisible();
    await page.getByTestId('l5-action-reduce_refuse').click();
    await expect(page.getByTestId('l5-wave-count')).toContainText('1 / 3 handled');

    expect(consoleErrors).toEqual([]);
  });
});
