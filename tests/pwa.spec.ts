import { expect, test } from '@playwright/test';

interface ManifestIcon {
  src: string;
  sizes?: string;
  type?: string;
  purpose?: string;
}

interface WebAppManifest {
  name?: string;
  short_name?: string;
  display?: string;
  orientation?: string;
  theme_color?: string;
  background_color?: string;
  icons?: ManifestIcon[];
}

test.describe('Eco Warriors PWA & Offline Readiness', () => {
  test('serves valid manifest + icons, registers service worker on preview, and has zero console errors in mobile landscape', async ({
    page,
    request,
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

    // Exactly one manifest link (no duplicate/conflicting manifest)
    const manifestLinks = page.locator('link[rel="manifest"]');
    await expect(manifestLinks).toHaveCount(1);
    const manifestHref = await manifestLinks.first().getAttribute('href');
    expect(manifestHref).toBeTruthy();

    // Manifest fetches cleanly and has required mobile landscape PWA fields
    const manifestUrl = new URL(manifestHref!, page.url()).toString();
    const manifestResp = await request.get(manifestUrl);
    expect(manifestResp.status()).toBe(200);
    const manifest = (await manifestResp.json()) as WebAppManifest;

    expect(manifest.display).toBe('standalone');
    expect(manifest.orientation).toBe('landscape');
    expect(manifest.theme_color).toBe('#1f7a4c');
    expect(manifest.background_color).toBe('#133a27');
    expect(manifest.icons?.length).toBeGreaterThanOrEqual(3);

    const has192 = manifest.icons?.some((i) => i.sizes === '192x192');
    const has512 = manifest.icons?.some((i) => i.sizes === '512x512' && i.purpose !== 'maskable');
    const hasMaskable = manifest.icons?.some(
      (i) => i.sizes === '512x512' && i.purpose?.includes('maskable')
    );
    expect(has192).toBe(true);
    expect(has512).toBe(true);
    expect(hasMaskable).toBe(true);

    // Every icon in manifest returns HTTP 200 image/png
    for (const icon of manifest.icons ?? []) {
      const iconUrl = new URL(icon.src, page.url()).toString();
      const iconResp = await request.get(iconUrl);
      expect(iconResp.status(), `Icon ${icon.src} should load`).toBe(200);
      expect(iconResp.headers()['content-type']).toContain('image/png');
      const body = await iconResp.body();
      expect(body.byteLength).toBeGreaterThan(1000);
    }

    // Apple touch icon link is present and valid PNG
    const appleIconHref = await page
      .locator('link[rel="apple-touch-icon"]')
      .first()
      .getAttribute('href');
    expect(appleIconHref).toBeTruthy();
    const appleIconResp = await request.get(new URL(appleIconHref!, page.url()).toString());
    expect(appleIconResp.status()).toBe(200);
    expect(appleIconResp.headers()['content-type']).toContain('image/png');

    // Service worker registers and activates cleanly on preview
    const swStatus = await page.evaluate(async () => {
      if (!('serviceWorker' in navigator)) {
        return { supported: false, active: false, scope: '' };
      }
      const reg = await navigator.serviceWorker.ready;
      return {
        supported: true,
        active: Boolean(reg.active),
        scope: reg.scope,
      };
    });
    expect(swStatus.supported).toBe(true);
    expect(swStatus.active).toBe(true);
    expect(swStatus.scope).toContain('http://127.0.0.1:4173/');

    // Optional Install Game button stays hidden until beforeinstallprompt fires
    await expect(page.getByTestId('home-install')).toBeHidden();
    await page.evaluate(() => {
      const event = new Event('beforeinstallprompt', { cancelable: true }) as Event & {
        platforms: string[];
        prompt: () => Promise<void>;
        userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
      };
      event.platforms = ['web'];
      event.prompt = async () => {};
      event.userChoice = Promise.resolve({ outcome: 'dismissed', platform: 'web' });
      window.dispatchEvent(event);
    });
    await expect(page.getByTestId('home-install')).toBeVisible();

    expect(consoleErrors).toEqual([]);
  });
});
