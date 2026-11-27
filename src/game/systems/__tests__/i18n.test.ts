import { describe, expect, it } from 'vitest';
import { t } from '../i18n';
import { en } from '../i18n/en';

describe('i18n', () => {
  it('resolves static English keys', () => {
    expect(t('app.title')).toBe(en['app.title']);
    expect(t('home.play')).toBeTruthy();
  });

  it('interpolates {placeholder} parameters cleanly', () => {
    const progress = t('hud.progress', { count: 3, total: 10 });
    expect(progress).toContain('3');
    expect(progress).toContain('10');
    expect(progress).not.toContain('{count}');
    expect(progress).not.toContain('{total}');
  });

  it('falls back to English when locale is ml and no ml dictionary is loaded yet', () => {
    expect(t('app.title', undefined, 'ml')).toBe(en['app.title']);
  });

  it('enforces mandatory child-safety guidance on aa_battery, medicine_strip, and glass_jar', () => {
    const batteryHint = t('item.aa_battery.hint').toLowerCase();
    expect(batteryHint).toContain('adult');
    expect(batteryHint).toContain('leak');

    const medicineHint = t('item.medicine_strip.hint').toLowerCase();
    expect(medicineHint).toContain('adult');
    expect(medicineHint).toMatch(/never.*(open|swallow|flush)/);

    const glassHint = t('item.glass_jar.hint').toLowerCase();
    expect(glassHint).toContain('adult');
    expect(glassHint).toContain('bare hands');
  });
});
