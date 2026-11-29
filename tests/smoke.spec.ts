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
});
