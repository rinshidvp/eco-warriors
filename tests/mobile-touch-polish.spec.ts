import { expect, test, type CDPSession, type Page } from '@playwright/test';
import { projectLogicalToViewport } from '../src/game/systems/viewportLayout';

const GAME_WIDTH = 1280;
const GAME_HEIGHT = 720;
const SLOT_COORDS = [
  { x: 360, y: 322 },
  { x: 570, y: 362 },
  { x: 790, y: 322 },
  { x: 1010, y: 362 },
] as const;
const BIN_X = [260, 515, 770, 1025] as const;
const BIN_Y = 585;

const TEST_VIEWPORTS = [
  { name: '1280x720', width: 1280, height: 720, isMobile: false, deviceScaleFactor: 1 },
  { name: '844x390', width: 844, height: 390, isMobile: true, deviceScaleFactor: 2 },
  { name: '915x412', width: 915, height: 412, isMobile: true, deviceScaleFactor: 3 },
] as const;

function createScreenProjector(box: { x: number; y: number; width: number; height: number }) {
  return (lx: number, ly: number) => {
    const pt = projectLogicalToViewport(lx, ly, box.width, box.height, GAME_WIDTH, GAME_HEIGHT);
    return { x: box.x + pt.x, y: box.y + pt.y };
  };
}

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

for (const vp of TEST_VIEWPORTS) {
  test.describe(`Full-bleed touch & UI polish (${vp.name})`, () => {
    test.use({
      viewport: { width: vp.width, height: vp.height },
      hasTouch: true,
      isMobile: vp.isMobile,
      deviceScaleFactor: vp.deviceScaleFactor,
    });

    test('verifies full-bleed canvas, DPR backing buffer, touch drag-and-drop hitboxes, zero scroll, tap-to-select, live resize, and UI layout hygiene', async ({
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

      // 0. Verify full-bleed canvas fills 100% of viewport with DPR-capped (<=2x) backing buffer
      const initialBox = await canvas.boundingBox();
      expect(initialBox).not.toBeNull();
      expect(Math.abs(initialBox!.x)).toBeLessThanOrEqual(1);
      expect(Math.abs(initialBox!.y)).toBeLessThanOrEqual(1);
      expect(Math.abs(initialBox!.width - vp.width)).toBeLessThanOrEqual(1);
      expect(Math.abs(initialBox!.height - vp.height)).toBeLessThanOrEqual(1);

      const expectedDpr = Math.min(2, vp.deviceScaleFactor);
      const backingSize = await page.evaluate(() => {
        const c = document.querySelector('#game-container canvas') as HTMLCanvasElement | null;
        return c ? { width: c.width, height: c.height } : null;
      });
      expect(backingSize).not.toBeNull();
      expect(Math.abs(backingSize!.width - Math.round(vp.width * expectedDpr))).toBeLessThanOrEqual(2);
      expect(Math.abs(backingSize!.height - Math.round(vp.height * expectedDpr))).toBeLessThanOrEqual(2);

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
      const toScreen = createScreenProjector(canvasBox!);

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

      // 9. Live viewport resize during gameplay keeps full-bleed canvas & DPR backing synced
      if (vp.isMobile) {
        const resizedW = vp.width === 844 ? 915 : 844;
        const resizedH = vp.height === 390 ? 412 : 390;
        await page.setViewportSize({ width: resizedW, height: resizedH });
        await page.waitForTimeout(200);
        const resizedBox = await canvas.boundingBox();
        expect(resizedBox).not.toBeNull();
        expect(Math.abs(resizedBox!.width - resizedW)).toBeLessThanOrEqual(1);
        expect(Math.abs(resizedBox!.height - resizedH)).toBeLessThanOrEqual(1);
        const resizedBacking = await page.evaluate(() => {
          const c = document.querySelector('#game-container canvas') as HTMLCanvasElement | null;
          return c ? { width: c.width, height: c.height } : null;
        });
        expect(Math.abs(resizedBacking!.width - Math.round(resizedW * expectedDpr))).toBeLessThanOrEqual(2);
        expect(Math.abs(resizedBacking!.height - Math.round(resizedH * expectedDpr))).toBeLessThanOrEqual(2);
      }

      // 10. Pause modal layout check (if still playing)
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

    test('displays lightbulb badge (never "0") on wrong drop at 0 points', async ({ page }) => {
      const consoleErrors: string[] = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });
      page.on('pageerror', (err) => consoleErrors.push(err.message));

      const cdp = await page.context().newCDPSession(page);
      await page.goto('/');
      await page.getByTestId('home-play').tap();
      await page.getByTestId('play-level-1').tap();
      await expect(page.getByTestId('hud-score')).toContainText('0');
      await page.waitForTimeout(350);

      const canvas = page.locator('#game-container canvas');
      const box = (await canvas.boundingBox())!;
      const toScreen = createScreenProjector(box);

      let verifiedZeroWrongDrop = false;
      for (let attempt = 0; attempt < 10; attempt += 1) {
        const slot0 = toScreen(SLOT_COORDS[0].x, SLOT_COORDS[0].y);
        const targetBin = toScreen(BIN_X[attempt % BIN_X.length]!, BIN_Y);
        await dispatchTouchDrag(cdp, slot0.x, slot0.y, targetBin.x, targetBin.y);

        const dialogue = page.getByTestId('unni-dialogue');
        await expect(dialogue).toBeVisible({ timeout: 2000 });
        const scoreText = (await page.getByTestId('hud-score').textContent()) ?? '';
        if (/(?:^|\D)0\s*pts\b/.test(scoreText)) {
          const deltaText = (await dialogue.locator('.unni-toast-delta').textContent())?.trim();
          expect(deltaText).toBe('💡');
          expect(deltaText).not.toBe('0');
          verifiedZeroWrongDrop = true;
          break;
        }

        // First drop happened to be correct (25% chance); restart level cleanly to get a 0-point wrong drop
        await page.getByTestId('hud-pause').tap();
        await expect(page.getByTestId('pause-modal')).toBeVisible();
        await page.getByTestId('pause-restart').tap();
        await expect(page.getByTestId('hud-score')).toContainText('0');
        await page.waitForTimeout(350);
      }

      expect(verifiedZeroWrongDrop).toBe(true);
      expect(consoleErrors).toEqual([]);
    });
  });
}
