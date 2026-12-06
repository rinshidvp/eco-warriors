import { expect, test } from '@playwright/test';

test.describe('Eco Warriors MVP mobile smoke', () => {
  test('navigates Home -> Level Select -> Level 1 HUD -> Pause/Resume -> Mute with zero console errors in landscape', async ({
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
    await page.goto('/');

    // Phaser canvas is visible and RotateOverlay is hidden in landscape
    const canvas = page.locator('#game-container canvas');
    await expect(canvas).toBeVisible();
    await expect(page.getByRole('dialog', { name: 'Rotate your phone' })).toBeHidden();

    // Home Screen -> TKMCE badge & Credits modal -> Level Select
    const tkmceBadge = page.getByTestId('home-tkmce-badge');
    await expect(tkmceBadge).toBeVisible();
    await expect(tkmceBadge).toContainText('TKMCE CSE Department');
    await tkmceBadge.click();
    await expect(page.getByTestId('credits-modal')).toBeVisible();
    await expect(page.getByTestId('credits-modal')).toContainText('TKM College of Engineering, Kollam');
    await page.getByTestId('credits-close').click();
    await expect(page.getByTestId('credits-modal')).toBeHidden();

    await expect(page.getByTestId('home-play')).toBeVisible();
    await page.getByTestId('home-play').click();

    // Level Select shows 5 cards with Levels 2-5 locked
    await expect(page.getByTestId('level-cards-grid')).toBeVisible();
    for (let id = 1; id <= 5; id += 1) {
      await expect(page.getByTestId(`level-card-${id}`)).toBeVisible();
    }
    for (let id = 2; id <= 5; id += 1) {
      await expect(page.getByTestId(`locked-level-${id}`)).toBeDisabled();
    }

    // Start Level 1
    await page.getByTestId('play-level-1').click();

    // Verify initial HUD counters
    await expect(page.getByTestId('hud-progress')).toContainText('0 / 10');
    await expect(page.getByTestId('hud-score')).toContainText('0');
    await expect(page.getByTestId('hud-lives')).toHaveAttribute('aria-label', /3/);
    const timer = page.getByTestId('hud-timer');
    await expect(timer).toBeVisible();

    // Pause freezes timer
    await page.getByTestId('hud-pause').click();
    await expect(page.getByTestId('pause-modal')).toBeVisible();
    const pausedTimeText = await timer.textContent();
    await page.waitForTimeout(1400);
    await expect(timer).toHaveText(pausedTimeText ?? '');

    // Resume continues countdown
    await page.getByTestId('pause-resume').click();
    await expect(page.getByTestId('pause-modal')).toBeHidden();
    await expect(timer).not.toHaveText(pausedTimeText ?? '', { timeout: 3000 });

    // Mute toggles cleanly
    const muteBtn = page.getByTestId('hud-mute');
    await expect(muteBtn).toHaveAttribute('aria-pressed', 'false');
    await muteBtn.click();
    await expect(muteBtn).toHaveAttribute('aria-pressed', 'true');

    expect(consoleErrors).toEqual([]);
  });

  test('shows Rotate your phone overlay in mobile portrait', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    const rotateOverlay = page.getByRole('dialog', { name: 'Rotate your phone' });
    await expect(rotateOverlay).toBeVisible();
  });

  test('Level 2: shows updated 5-level catalog, unlocks via ?unlockAll=1 without persisting, plays Stop 1 decision + feedback + Pause/Resume in landscape, and shows RotateOverlay in portrait', async ({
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
    await page.goto('/');
    await page.getByTestId('home-play').click();

    // Verify updated 5-level names and locked Level 2 hint copy
    await expect(page.getByTestId('level-card-1')).toContainText('Bin Master Challenge');
    await expect(page.getByTestId('level-card-2')).toContainText('Destination Race');
    await expect(page.getByTestId('level-card-3')).toContainText('Fox & Grapes');
    await expect(page.getByTestId('level-card-4')).toContainText('Home Clean Challenge');
    await expect(page.getByTestId('level-card-5')).toContainText('Plastic Monster');

    await expect(page.getByTestId('locked-level-2')).toBeDisabled();
    await expect(page.getByTestId('locked-level-2')).toContainText('Complete Level 1 to unlock');
    await expect(page.getByTestId('locked-level-3')).toContainText('Complete Level 2 to unlock');
    await expect(page.getByTestId('locked-level-4')).toContainText('Complete Level 3 to unlock');
    await expect(page.getByTestId('locked-level-5')).toContainText('Complete Level 4 to unlock');

    // Visit with ?unlockAll=1 -> Levels 2-5 unlock without mutating localStorage
    await page.goto('/?unlockAll=1');
    await page.getByTestId('home-play').click();
    await expect(page.getByTestId('play-level-2')).toBeVisible();
    await expect(page.getByTestId('play-level-3')).toBeVisible();
    await expect(page.getByTestId('play-level-4')).toBeVisible();
    await expect(page.getByTestId('play-level-5')).toBeVisible();

    const storedProgress = await page.evaluate(() =>
      window.localStorage.getItem('eco_warriors_progress_v1'),
    );
    expect(storedProgress).toBeNull();

    // Enter Level 2
    await page.getByTestId('play-level-2').click();
    await expect(page.getByTestId('l2-hud')).toBeVisible();
    await expect(page.getByTestId('l2-hud-stop')).toContainText('Stop 1 / 7');
    await expect(page.getByTestId('l2-hud-energy')).toContainText('50%');
    await expect(page.locator('.l2-energy-track')).toBeVisible();
    await expect(page.getByTestId('l2-hud-score')).toContainText('0 pts');
    await expect(page.getByTestId('l2-hud-racebar')).toBeVisible();

    // Wait for Stop 1 decision card
    const decisionCard = page.getByTestId('l2-decision-card');
    await expect(decisionCard).toBeVisible({ timeout: 6000 });

    // Pause via Escape key and Resume via modal
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('pause-modal')).toBeVisible();
    await page.getByTestId('pause-resume').click();
    await expect(page.getByTestId('pause-modal')).toBeHidden();
    await expect(decisionCard).toBeVisible();

    // Choose the eco-friendly option -> Speed Boost toast + score & energy update
    await page.locator('[data-choice-kind="eco"]').click();
    await expect(page.getByTestId('unni-dialogue')).toBeVisible();
    await expect(page.getByTestId('l2-hud-score')).toContainText('15 pts');
    await expect(page.getByTestId('l2-hud-energy')).toContainText('60%');

    // Wait for Stop 2 decision card and choose the wasteful option -> blocking Eco-Tip modal
    await expect(page.getByTestId('l2-hud-stop')).toContainText('Stop 2 / 7', { timeout: 7000 });
    await expect(decisionCard).toBeVisible({ timeout: 7000 });
    await page.locator('[data-choice-kind="wasteful"]').click();
    await expect(page.getByTestId('l2-ecotip-modal')).toBeVisible();
    await expect(page.getByTestId('l2-hud-energy')).toContainText('45%');
    await page.getByTestId('l2-keep-racing').click();
    await expect(page.getByTestId('l2-ecotip-modal')).toBeHidden();

    // Pause -> Restart resets cleanly to Stop 1 / 7 and resumes race smoothly
    await page.getByTestId('l2-hud-pause').click();
    await expect(page.getByTestId('pause-modal')).toBeVisible();
    await page.getByTestId('pause-restart').click();
    await expect(page.getByTestId('pause-modal')).toBeHidden();
    await expect(page.getByTestId('l2-hud-stop')).toContainText('Stop 1 / 7');
    await expect(page.getByTestId('l2-hud-energy')).toContainText('50%');
    await expect(page.getByTestId('l2-hud-score')).toContainText('0 pts');
    await expect(decisionCard).toBeVisible({ timeout: 6000 });

    // Portrait orientation on Level 2 displays RotateOverlay
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByRole('dialog', { name: 'Rotate your phone' })).toBeVisible();

    expect(consoleErrors).toEqual([]);
  });
});
