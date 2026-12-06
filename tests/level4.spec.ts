import { expect, test } from '@playwright/test';

test.describe('Eco Warriors Level 4: Home Clean Challenge mobile flow', () => {
  test('cleans Kitchen -> Bedroom -> Bathroom with wrong-choice retry, help, keyboard controls, pause/resume, Super Hero badge, persistence, and replay', async ({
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

    // Home -> Level Select: Levels 4 & 5 unlocked via unlockAll
    await page.getByTestId('home-play').click();
    await expect(page.getByTestId('play-level-4')).toBeVisible();
    await expect(page.getByTestId('play-level-5')).toBeVisible();

    // Enter Level 4
    await page.getByTestId('play-level-4').click();
    await expect(page.getByTestId('l4-hud')).toBeVisible();
    await expect(page.getByTestId('l4-hud-room')).toContainText('Room 1 / 3');
    await expect(page.getByTestId('l4-hud-room')).toContainText('Kitchen');
    await expect(page.getByTestId('l4-hud-cleanliness')).toContainText('0% Clean');
    await expect(page.getByTestId('l4-hud-score')).toContainText('0 pts');
    await expect(page.getByTestId('l4-room-kitchen')).toBeVisible();

    // Pause via Escape freezes countdown; Resume continues cleanly
    const timer = page.getByTestId('l4-hud-timer');
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('pause-modal')).toBeVisible();
    const pausedTimeText = await timer.textContent();
    await page.waitForTimeout(1300);
    await expect(timer).toHaveText(pausedTimeText ?? '');
    await page.getByTestId('pause-resume').click();
    await expect(page.getByTestId('pause-modal')).toBeHidden();

    // Kitchen Item 1: Wrong choice explains why & keeps item for retry
    await page.getByTestId('l4-item-veg_peels').click();
    await page.getByTestId('l4-bin-dry_recyclable').click();
    await expect(page.getByTestId('l4-feedback')).toHaveAttribute('data-feedback-kind', 'wrong');
    await expect(page.getByTestId('l4-item-veg_peels')).toBeVisible();

    // Request Help hint via button
    await page.getByTestId('l4-help-btn').click();
    await expect(page.getByTestId('l4-feedback')).toHaveAttribute('data-feedback-kind', 'help');

    // Retry veg_peels via keyboard '1' (Biodegradable)
    await page.keyboard.press('1');
    await expect(page.getByTestId('l4-feedback')).toHaveAttribute('data-feedback-kind', 'correct');
    await expect(page.getByTestId('l4-room-count')).toContainText('1 / 3 cleaned');

    // Finish Kitchen: rinsed_milk_packet -> Clean Dry, broken_glass_cup -> Ask an Adult
    await page.getByTestId('l4-item-rinsed_milk_packet').click();
    await page.getByTestId('l4-bin-dry_recyclable').click();
    await page.getByTestId('l4-item-broken_glass_cup').click();
    await page.getByTestId('l4-bin-ask_adult').click();

    // Room 2: Bedroom
    await expect(page.getByTestId('l4-hud-room')).toContainText('Room 2 / 3');
    await expect(page.getByTestId('l4-hud-room')).toContainText('Bedroom');
    await expect(page.getByTestId('l4-room-bedroom')).toBeVisible();

    await page.getByTestId('l4-item-old_phone_charger').click();
    await page.getByTestId('l4-bin-ewaste_safe').click();
    await page.getByTestId('l4-item-leaking_battery').click();
    await page.keyboard.press('5'); // Ask an Adult via keyboard
    await page.getByTestId('l4-item-scrap_notebooks').click();
    await page.getByTestId('l4-bin-dry_recyclable').click();

    // Room 3: Bathroom (separate sanitary stream + safe adult medicine handling)
    await expect(page.getByTestId('l4-hud-room')).toContainText('Room 3 / 3');
    await expect(page.getByTestId('l4-hud-room')).toContainText('Bathroom');
    await expect(page.getByTestId('l4-room-bathroom')).toBeVisible();

    await page.getByTestId('l4-item-used_sanitary_pad').click();
    await page.getByTestId('l4-bin-sanitary_sealed').click();
    await page.getByTestId('l4-item-expired_medicine_strip').click();
    await page.getByTestId('l4-bin-ask_adult').click();
    await page.getByTestId('l4-item-rinsed_shampoo_bottle').click();
    await page.getByTestId('l4-bin-dry_recyclable').click();

    // Win Completion Modal shows Super Hero badge, stars, and unlocked Level 5 CTA
    await expect(page.getByTestId('completion-modal')).toBeVisible();
    await expect(page.getByTestId('completion-stars')).toBeVisible();
    await expect(page.getByTestId('completion-superhero-badge')).toBeVisible();
    await expect(page.getByTestId('completion-next-level-5')).toBeEnabled();
    await expect(page.getByTestId('completion-next-level-5')).toContainText('Level 5');

    // Progress & badge persisted under eco_warriors_progress_v1
    const savedProgress = await page.evaluate(() => {
      const raw = window.localStorage.getItem('eco_warriors_progress_v1');
      return raw ? JSON.parse(raw) : null;
    });
    expect(savedProgress?.levels?.[4]?.completed).toBe(true);
    expect(savedProgress?.levels?.[4]?.badgeEarned).toBe(true);
    expect(savedProgress?.levels?.[4]?.bestScore).toBeGreaterThan(0);

    // Replay resets cleanly to Kitchen (Room 1 / 3)
    await page.getByTestId('completion-replay').click();
    await expect(page.getByTestId('completion-modal')).toBeHidden();
    await expect(page.getByTestId('l4-hud-room')).toContainText('Room 1 / 3');
    await expect(page.getByTestId('l4-hud-cleanliness')).toContainText('0% Clean');
    await expect(page.getByTestId('l4-hud-score')).toContainText('0 pts');
    await expect(page.getByTestId('l4-room-kitchen')).toBeVisible();

    // Portrait orientation displays RotateOverlay
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByRole('dialog', { name: 'Rotate your phone' })).toBeVisible();

    expect(consoleErrors).toEqual([]);
  });

  test('handles countdown timeout without Super Hero badge and allows clean Try Again replay', async ({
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
    await page.goto('/?unlockAll=1&l4Time=2');
    await page.getByTestId('home-play').click();
    await page.getByTestId('play-level-4').click();

    await expect(page.getByTestId('l4-hud')).toBeVisible();
    await expect(page.getByTestId('completion-modal')).toBeVisible({ timeout: 5000 });
    await expect(page.getByTestId('completion-modal')).toContainText('Time Is Up');
    await expect(page.getByTestId('completion-superhero-badge')).toHaveCount(0);

    // Try Again resets timer and returns to Room 1 / 3
    await page.getByTestId('completion-replay').click();
    await expect(page.getByTestId('completion-modal')).toBeHidden();
    await expect(page.getByTestId('l4-hud-room')).toContainText('Room 1 / 3');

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
    await page.getByTestId('play-level-4').click();

    await expect(page.getByTestId('l4-room-kitchen')).toBeVisible();
    await page.getByTestId('l4-bin-biodegradable').click();
    await expect(page.getByTestId('l4-room-count')).toContainText('1 / 3 cleaned');
    expect(consoleErrors).toEqual([]);
  });
});
