const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const app = process.env.APP_URL || 'http://127.0.0.1:8765/ipa-keyboard/';
const baseline = process.env.BASELINE_URL;
fs.mkdirSync('qa-production', { recursive: true });
(async () => {
  const results = [];
  for (const [name, engine] of Object.entries({ chromium, webkit })) {
    const browser = await engine.launch();
    for (const width of [393, 1280]) {
      const p = await browser.newPage({ viewport: { width, height: 1000 }, serviceWorkers: 'block' });
      for (const [label, url] of [...(baseline ? [['before', baseline]] : []), ['after', app]]) {
        await p.goto(url);
        await p.evaluate(() => window.esaI18n.ready);
        for (const dark of [false, true]) {
          if (await p.locator('#contrastToggle').getAttribute('aria-pressed') !== String(dark)) await p.locator('#contrastToggle').click();
          if (await p.locator('#settingsToggle').getAttribute('aria-expanded') !== 'true') await p.locator('#settingsToggle').click();
          for (const [button, id] of [['fontInfoBtn', 'fontInfoDialog'], ['offlineInfoBtn', 'offlineInfoDialog']]) {
            await p.locator('#' + button).click();
            const dialog = p.locator('#' + id);
            await dialog.focus();
            const surface = await dialog.evaluate(e => {
              const s = getComputedStyle(e);
              return { focused: document.activeElement === e, outlineStyle: s.outlineStyle, outlineColor: s.outlineColor, border: s.border, shadow: s.boxShadow };
            });
            assert(surface.focused, 'Exercise focus on the dialog surface itself');
            if (label === 'after') assert.equal(surface.outlineStyle, 'none');
            if (width === 393) await p.screenshot({ path: `qa-production/surface-${label}-${id}-${name}-${dark ? 'dark' : 'light'}.png` });
            const close = dialog.locator('[data-close-dialog]');
            await close.focus();
            const control = await close.evaluate(e => { const s = getComputedStyle(e); return { style: s.outlineStyle, color: s.outlineColor }; });
            assert.equal(control.style, 'solid');
            assert.equal(control.color, dark ? 'rgb(104, 66, 28)' : 'rgb(128, 99, 173)');
            await close.click();
            assert(await p.locator('#settingsPanel').isVisible());
            results.push({ name, width, label, dark, id, surface, control });
          }
        }
      }
      console.log('PASS DIALOG SURFACE', name, width, 'both themes, both dialogs, retained control focus and settings');
      await p.close();
    }
    await browser.close();
  }
  if (baseline) for (const after of results.filter(x => x.label === 'after')) {
    const before = results.find(x => x.label === 'before' && x.name === after.name && x.width === after.width && x.dark === after.dark && x.id === after.id);
    assert.equal(after.surface.border, before.surface.border);
    assert.equal(after.surface.shadow, before.surface.shadow);
  }
  fs.writeFileSync('qa-production/dialog-surface-results.json', JSON.stringify(results, null, 2));
})().catch(e => { console.error(e); process.exit(1); });
