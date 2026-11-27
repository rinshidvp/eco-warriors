import { expect, test, type CDPSession, type Page } from '@playwright/test';

const GAME_WIDTH = 1280;
const GAME_HEIGHT = 720;
const SLOT_COORDS = [
  { x: 360, y: 330 },
  { x: 570, y: 355 },
  { x: 790, y: 330 },
  { x: 1010, y: 355 },
] as const;
const BIN_X = [260, 515, 770, 1025] as const;
const BIN_Y = 585;

const MOBILE_LANDSCAPE_VIEWPORTS = [
  { name: '844x390', width: 844, height: 390 },
  { name: '915x412', width: 915, height: 412 },
] as const;

async function dispatchTouchDrag(
  cdp: CDPSession,
  startX: number,
  startY: number,
  endX: number,
  endY: number,
  steps = 10,
): Promise<void> {
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [
      { x: Math.round(startX), y: Math.round(startY), id: 1, radiusX: 12, radiusY: 12, force: 1 },
    ],
  });

  for (let i = 1; i <= steps; i += 1) {
    const t = i / steps;
    const x = startX + (endX - startX) * t;
    const y = startY + (endY - startY) * t;
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [
        { x: Math.round(x), y: Math.round(y), id: 1, radiusX: 12, radiusY: 12, force: 1 },
      ],
    });
    await new Promise((resolve) => setTimeout(resolve, 16));
  }

  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchEnd',
    touchPoints: [],
  });
}

async function dispatchTouchTap(cdp: CDPSession, x: number, y: number): Promise<void> {
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: Math.round(x), y: Math.round(y), id: 1, radiusX: 10, radiusY: 10, force: 1 }],
  });
  await new Promise((resolve) => setTimeout(resolve, 30));
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchEnd',
    touchPoints: [],
  });
}

async function assertLayoutHygiene(page: Page): Promise<void> {
  const report = await page.evaluate(() => {
    const overflow = {
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      scrollHeight: document.documentElement.scrollHeight,
      clientHeight: document.documentElement.clientHeight,
    };

    const undersizedButtons = Array.from(document.querySelectorAll('button'))
      .map((btn) => {
        const r = btn.getBoundingClientRect();
        return {
          id: btn.getAttribute('data-testid') || btn.textContent?.trim() || 'button',
          w: Math.round(r.width * 10) / 10,
          h: Math.round(r.height * 10) / 10,
        };
      })
      .filter((b) => b.w > 0 && b.h > 0 && (b.w < 43.5 || b.h < 43.5));

    const sub12Texts = Array.from(document.querySelectorAll('h1,h2,h3,p,span,strong,footer,button,div'))
      .filter((el) =>
        Array.from(el.childNodes).some((n) => n.nodeType === 3 && (n.textContent?.trim().length ?? 0) > 0),
      )
      .map((el) => {
        const cs = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return {
          cls: el.className?.toString() || el.tagName,
          fontSize: parseFloat(cs.fontSize),
          visible: r.width > 0 && r.height > 0,
        };
      })
      .filter((x) => x.visible && x.fontSize < 12);

    return { overflow, undersizedButtons, sub12Texts };
  });

  expect(report.overflow.scrollWidth).toBeLessThanOrEqual(report.overflow.clientWidth);
  expect(report.overflow.scrollHeight).toBeLessThanOrEqual(report.overflow.clientHeight);
  expect(report.undersizedButtons).toEqual([]);
  expect(report.sub12Texts).toEqual([]);
}

for (const vp of MOBILE_LANDSCAPE_VIEWPORTS) {
  test.describe(`Mobile landscape touch & UI polish (${vp.name})`, () => {
    test.use({
      viewport: { width: vp.width, height: vp.height },
      hasTouch: true,
      isMobile: true,
    });

    test('verifies touch drag-and-drop hitboxes, zero scroll, tap-to-select, and UI layout hygiene', async ({
      page,
    }) => {
      const consoleErrors: string[] = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });
      page.on('pageerror', (err) => consoleErrors.push(err.message));

      const cdp = await page.context().newCDPSession(page);
      await page.goto('/');

      const canvas = page.locator('#game-container canvas');
      await expect(canvas).toBeVisible();
      await page.waitForTimeout(300);

      // 1. Verify touch-action: none and overscroll-behavior: none on canvas & root
      const touchCss = await page.evaluate(() => {
        const c = document.querySelector('#game-container canvas');
        const cs = c ? getComputedStyle(c) : null;
        return cs
          ? { touchAction: cs.touchAction, overscrollBehavior: cs.overscrollBehavior }
          : null;
      });
      expect(touchCss).toEqual({ touchAction: 'none', overscrollBehavior: 'none' });

      // 2. Home Screen layout check
      await assertLayoutHygiene(page);

      // 3. Level Select layout check
      await page.getByTestId('home-play').tap();
      await expect(page.getByTestId('level-cards-grid')).toBeVisible();
      await assertLayoutHygiene(page);

      // 4. Level 1 Gameplay layout + HUD/Bin non-overlap check
      await page.getByTestId('play-level-1').tap();
      await expect(page.getByTestId('hud-progress')).toContainText('0 / 10');
      await page.waitForTimeout(350);
      await assertLayoutHygiene(page);

      const canvasBox = await canvas.boundingBox();
      expect(canvasBox).not.toBeNull();
      const box = canvasBox!;
      const toScreen = (lx: number, ly: number) => ({
        x: box.x + (lx / GAME_WIDTH) * box.width,
        y: box.y + (ly / GAME_HEIGHT) * box.height,
      });

      const hudBox = await page.locator('.hud-bar').boundingBox();
      expect(hudBox).not.toBeNull();
      const binTopScreenY = toScreen(0, BIN_Y - 120).y;
      expect(hudBox!.y + hudBox!.height).toBeLessThan(binTopScreenY);

      // 5. Positive CDP touch drag from CENTER (0, 0) of Slot 0 into Bin 0
      const slot0Center = toScreen(SLOT_COORDS[0].x, SLOT_COORDS[0].y);
      const bin0 = toScreen(BIN_X[0], BIN_Y);
      await dispatchTouchDrag(cdp, slot0Center.x, slot0Center.y, bin0.x, bin0.y);
      await expect(page.getByTestId('unni-dialogue')).toBeVisible({ timeout: 2000 });

      // Toast must not overlap the bins
      const toastBox = await page.getByTestId('unni-dialogue').boundingBox();
      expect(toastBox).not.toBeNull();
      expect(toastBox!.y + toastBox!.height).toBeLessThan(binTopScreenY);

      // 6. Positive CDP touch drag from BOTTOM-RIGHT (+32, +32) fat-finger offset of Slot 1 into Bin 1
      const slot1Br = toScreen(SLOT_COORDS[1].x + 32, SLOT_COORDS[1].y + 32);
      const bin1 = toScreen(BIN_X[1], BIN_Y);
      const beforeHud = await page.evaluate(() => ({
        score: document.querySelector('[data-testid="hud-score"]')?.textContent,
        lives: document.querySelector('[data-testid="hud-lives"]')?.getAttribute('aria-label'),
        progress: document.querySelector('[data-testid="hud-progress"]')?.textContent,
      }));
      await dispatchTouchDrag(cdp, slot1Br.x, slot1Br.y, bin1.x, bin1.y);
      await page.waitForTimeout(250);
      const afterHud = await page.evaluate(() => ({
        score: document.querySelector('[data-testid="hud-score"]')?.textContent,
        lives: document.querySelector('[data-testid="hud-lives"]')?.getAttribute('aria-label'),
        progress: document.querySelector('[data-testid="hud-progress"]')?.textContent,
      }));
      expect(afterHud).not.toEqual(beforeHud);

      // 7. Zero accidental page scroll after touch drags
      const scrollPos = await page.evaluate(() => ({ x: window.scrollX, y: window.scrollY }));
      expect(scrollPos).toEqual({ x: 0, y: 0 });

      // 8. Tap-to-Select fallback (tap item center, then tap bin)
      // Wait briefly in case slot 2 is active and check HUD updates
      const slot2Center = toScreen(SLOT_COORDS[2].x, SLOT_COORDS[2].y);
      const bin2 = toScreen(BIN_X[2], BIN_Y);
      const beforeTapHud = await page.evaluate(() => ({
        score: document.querySelector('[data-testid="hud-score"]')?.textContent,
        lives: document.querySelector('[data-testid="hud-lives"]')?.getAttribute('aria-label'),
        progress: document.querySelector('[data-testid="hud-progress"]')?.textContent,
      }));
      await dispatchTouchTap(cdp, slot2Center.x, slot2Center.y);
      await page.waitForTimeout(120);
      await dispatchTouchTap(cdp, bin2.x, bin2.y);
      await page.waitForTimeout(350);
      const afterTapHud = await page.evaluate(() => ({
        score: document.querySelector('[data-testid="hud-score"]')?.textContent,
        lives: document.querySelector('[data-testid="hud-lives"]')?.getAttribute('aria-label'),
        progress: document.querySelector('[data-testid="hud-progress"]')?.textContent,
      }));
      expect(afterTapHud).not.toEqual(beforeTapHud);

      // 9. Pause modal layout check (if still playing)
      const completionVisible = await page.getByTestId('completion-modal').isVisible().catch(() => false);
      if (!completionVisible) {
        await page.getByTestId('hud-pause').tap();
        await expect(page.getByTestId('pause-modal')).toBeVisible();
        await page.waitForTimeout(180);
        await assertLayoutHygiene(page);
      } else {
        await assertLayoutHygiene(page);
      }

      expect(consoleErrors).toEqual([]);
    });
  });
}
