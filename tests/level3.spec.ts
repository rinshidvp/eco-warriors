import { expect, test } from '@playwright/test';

test.describe('Eco Warriors Level 3: Fox & Grapes mobile flow', () => {
  test('plays all 3 orchard scenes with wrong-choice retry, keyboard controls, pause/replay, progress persistence, and Level 4 unlock', async ({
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

    // Home -> Level Select
    await page.getByTestId('home-play').click();
    await expect(page.getByTestId('play-level-3')).toBeVisible();
    await expect(page.getByTestId('play-level-4')).toBeVisible();
    await expect(page.getByTestId('play-level-5')).toBeVisible();

    // Enter Level 3
    await page.getByTestId('play-level-3').click();
    await expect(page.getByTestId('l3-hud')).toBeVisible();
    await expect(page.getByTestId('l3-hud-scene')).toContainText('Scene 1 / 3');
    await expect(page.getByTestId('l3-hud-score')).toContainText('0 pts');
    await expect(page.getByTestId('l3-scene1-panel')).toBeVisible();

    // Pause via Escape and Resume
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('pause-modal')).toBeVisible();
    await page.getByTestId('pause-resume').click();
    await expect(page.getByTestId('pause-modal')).toBeHidden();

    // Scene 1: Wrong choice explains why and allows retry
    await page.getByTestId('l3-item-banana_peel').click();
    await page.getByTestId('l3-bin-plastic').click();
    await expect(page.getByTestId('l3-feedback')).toHaveAttribute('data-feedback-kind', 'wrong');
    await expect(page.getByTestId('l3-item-banana_peel')).toBeVisible();

    // Retry Banana Peel via keyboard '1' (Biodegradable)
    await page.keyboard.press('1');
    await expect(page.getByTestId('l3-feedback')).toHaveAttribute('data-feedback-kind', 'correct');
    await expect(page.getByTestId('l3-scene1-count')).toContainText('1 / 4');

    // Sort remaining 3 items into named bins
    await page.getByTestId('l3-item-chip_wrapper').click();
    await page.getByTestId('l3-bin-plastic').click();
    await page.getByTestId('l3-item-tin_can').click();
    await page.getByTestId('l3-bin-glass_metal').click();
    await page.getByTestId('l3-item-aa_battery').click();
    await page.getByTestId('l3-bin-ewaste_hazardous').click();

    // Scene 2: Pocket wrapper until reaching a bin
    await expect(page.getByTestId('l3-hud-scene')).toContainText('Scene 2 / 3');
    await expect(page.getByTestId('l3-step-pocket_trail')).toBeVisible();

    // Wrong choice first -> explains why and allows retry
    await page.getByTestId('l3-choice-bush').click();
    await expect(page.getByTestId('l3-feedback')).toHaveAttribute('data-feedback-kind', 'wrong');
    await expect(page.getByTestId('l3-step-pocket_trail')).toBeVisible();

    // Pocket the wrapper
    await page.getByTestId('l3-choice-pocket').click();
    await expect(page.getByTestId('l3-hud-pocket')).toContainText('Pocket: Wrapper');
    await expect(page.getByTestId('l3-step-pocket_bin')).toBeVisible();

    // Place wrapper in Plastic bin
    await page.getByTestId('l3-choice-plastic').click();

    // Scene 3: Compost grape scraps to earn the grapes
    await expect(page.getByTestId('l3-hud-scene')).toContainText('Scene 3 / 3');
    await expect(page.getByTestId('l3-step-compost_mix')).toBeVisible();

    // Wrong compost choice -> explains why & retries
    await page.getByTestId('l3-choice-plastic_mix').click();
    await expect(page.getByTestId('l3-feedback')).toHaveAttribute('data-feedback-kind', 'wrong');

    // Correct organic compost mix -> harvest grapes
    await page.getByTestId('l3-choice-organic').click();
    await expect(page.getByTestId('l3-step-compost_harvest')).toBeVisible();
    await page.getByTestId('l3-choice-feed_vine').click();

    // Completion modal shows win, stars, and unlocked Level 4 CTA
    await expect(page.getByTestId('completion-modal')).toBeVisible();
    await expect(page.getByTestId('completion-stars')).toBeVisible();
    await expect(page.getByTestId('completion-next-level-4')).toBeEnabled();
    await expect(page.getByTestId('completion-next-level-4')).toContainText('Level 4');

    // Progress persisted under eco_warriors_progress_v1
    const savedProgress = await page.evaluate(() => {
      const raw = window.localStorage.getItem('eco_warriors_progress_v1');
      return raw ? JSON.parse(raw) : null;
    });
    expect(savedProgress?.levels?.[3]?.completed).toBe(true);
    expect(savedProgress?.levels?.[3]?.bestScore).toBeGreaterThan(0);

    // Replay resets cleanly to Scene 1
    await page.getByTestId('completion-replay').click();
    await expect(page.getByTestId('completion-modal')).toBeHidden();
    await expect(page.getByTestId('l3-hud-scene')).toContainText('Scene 1 / 3');
    await expect(page.getByTestId('l3-hud-score')).toContainText('0 pts');
    await expect(page.getByTestId('l3-scene1-count')).toContainText('0 / 4');

    // Portrait orientation displays RotateOverlay
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByRole('dialog', { name: 'Rotate your phone' })).toBeVisible();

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
    await page.getByTestId('play-level-3').click();

    await expect(page.getByTestId('l3-scene1-panel')).toBeVisible();
    await page.getByTestId('l3-bin-biodegradable').click();
    await expect(page.getByTestId('l3-scene1-count')).toContainText('1 / 4');
    expect(consoleErrors).toEqual([]);
  });
});
