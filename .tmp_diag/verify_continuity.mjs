import { chromium } from '/usr/local/share/bun-global/node_modules/playwright-core/index.mjs';
import assert from 'node:assert/strict';

const BASE_URL = 'http://127.0.0.1:3000';
const CHROME_PATH =
  '/ms-playwright/chromium_headless_shell-1247/chrome-headless-shell-linux64/chrome-headless-shell';

async function cdpScreenshot(page, outPath) {
  const cdp = await page.context().newCDPSession(page);
  const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
  const fs = await import('node:fs');
  fs.writeFileSync(outPath, Buffer.from(data, 'base64'));
  await cdp.detach();
}

async function waitForSettledScene(page, expectedScene, timeoutMs = 4500) {
  await page.waitForFunction(
    (scene) => {
      const t = window.__PROWLX_SCENE_DIRECTOR__;
      return t && t.activeScene === scene && t.routeReady === true;
    },
    expectedScene,
    { timeout: timeoutMs }
  );
  // Wait a bit longer if still mid route transition
  await page.waitForFunction(
    (scene) => {
      const t = window.__PROWLX_SCENE_DIRECTOR__;
      return (
        t &&
        t.activeScene === scene &&
        (t.transitionOwner === 'settled' || t.transitionProgress >= 0.99)
      );
    },
    expectedScene,
    { timeout: timeoutMs }
  );
}

async function main() {
  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--no-sandbox'],
  });

  const results = {};

  try {
    // -----------------------------------------------------------------------
    // Desktop Suite: Tests A, B, C, D, E, G, K
    // -----------------------------------------------------------------------
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    const consoleErrors = [];
    const pageErrors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('canvas', { timeout: 15000 });
    await waitForSettledScene(page, 'hero');

    // Stamp persistent canvas element reference to confirm renderer/DOM instance never recreates
    await page.evaluate(() => {
      const canvas = document.querySelector('canvas');
      if (canvas) window.__PROWLX_INITIAL_CANVAS__ = canvas;
    });

    // TEST A: Universe -> Exchange with selected asset continuity
    await page.evaluate(() => {
      document.getElementById('tokens')?.scrollIntoView({ behavior: 'auto' });
    });
    await page.waitForTimeout(350);
    await page.locator('#tokens button', { hasText: /^ETH$/ }).first().click();
    await page.waitForTimeout(200);
    await page.locator('header nav a[href="/exchange"]').click();
    await waitForSettledScene(page, 'exchange');
    const testA = await page.evaluate(() => ({
      path: window.location.pathname,
      telemetry: window.__PROWLX_SCENE_DIRECTOR__,
      sameCanvas: document.querySelector('canvas') === window.__PROWLX_INITIAL_CANVAS__,
      canvasCount: document.querySelectorAll('canvas').length,
      heading: document.querySelector('h1')?.textContent?.trim(),
    }));
    assert.equal(testA.path, '/exchange');
    assert.equal(testA.telemetry.activeScene, 'exchange');
    assert.equal(testA.telemetry.selectedAsset, 'ETH');
    assert.equal(testA.sameCanvas, true);
    assert.equal(testA.canvasCount, 1);
    assert.ok(testA.heading?.includes('ETH'), `Expected ETH heading, got ${testA.heading}`);
    await cdpScreenshot(page, '/app/applet/.tmp_diag/cont_1440_exchange.png');
    results.testA = { ok: true, scene: testA.telemetry.activeScene, asset: testA.telemetry.selectedAsset };

    // Return to Universe -> TEST B: Universe -> Gift Cards via Hero CTA
    await page.locator('header nav a[href="/"]').click();
    await waitForSettledScene(page, 'hero');
    await page.locator('a[href="/gift-cards"]', { hasText: 'Gift Card Showroom' }).click();
    await waitForSettledScene(page, 'giftcards');
    const testB = await page.evaluate(() => ({
      path: window.location.pathname,
      telemetry: window.__PROWLX_SCENE_DIRECTOR__,
      sameCanvas: document.querySelector('canvas') === window.__PROWLX_INITIAL_CANVAS__,
      heading: document.querySelector('h1')?.textContent?.trim(),
    }));
    assert.equal(testB.path, '/gift-cards');
    assert.equal(testB.telemetry.activeScene, 'giftcards');
    assert.equal(testB.telemetry.transitionIntent, 'universe-to-giftcards');
    assert.equal(testB.sameCanvas, true);
    await cdpScreenshot(page, '/app/applet/.tmp_diag/cont_1440_giftcards.png');
    results.testB = { ok: true, scene: testB.telemetry.activeScene, intent: testB.telemetry.transitionIntent };

    // TEST C: Repeated Exchange <-> Gift Cards round-trips + in-memory draft retention
    await page.locator('header nav a[href="/exchange"]').click();
    await waitForSettledScene(page, 'exchange');
    await page.fill('#prowlx-crypto-amount', '3.75');
    await page.fill('#prowlx-order-note', 'Continuity draft check');

    await page.locator('header nav a[href="/gift-cards"]').click();
    await waitForSettledScene(page, 'giftcards');
    const midIntentC1 = await page.evaluate(() => window.__PROWLX_SCENE_DIRECTOR__.transitionIntent);
    assert.equal(midIntentC1, 'exchange-to-giftcards');

    await page.locator('header nav a[href="/exchange"]').click();
    await waitForSettledScene(page, 'exchange');
    const testC = await page.evaluate(() => ({
      intent: window.__PROWLX_SCENE_DIRECTOR__.transitionIntent,
      amount: document.querySelector('#prowlx-crypto-amount')?.value,
      note: document.querySelector('#prowlx-order-note')?.value,
      sameCanvas: document.querySelector('canvas') === window.__PROWLX_INITIAL_CANVAS__,
      canvasCount: document.querySelectorAll('canvas').length,
    }));
    assert.equal(testC.intent, 'giftcards-to-exchange');
    assert.equal(testC.amount, '3.75');
    assert.equal(testC.note, 'Continuity draft check');
    assert.equal(testC.sameCanvas, true);
    assert.equal(testC.canvasCount, 1);
    results.testC = { ok: true, amount: testC.amount, intent: testC.intent };

    // TEST D: Rapid multi-route clicking (interruption handling)
    const rapidPaths = ['/gift-cards', '/markets', '/about', '/contact'];
    for (const p of rapidPaths) {
      await page.locator(`header nav a[href="${p}"]`).click();
      await page.waitForTimeout(70);
    }
    await waitForSettledScene(page, 'contact', 5500);
    const testD = await page.evaluate(() => ({
      path: window.location.pathname,
      telemetry: window.__PROWLX_SCENE_DIRECTOR__,
      sameCanvas: document.querySelector('canvas') === window.__PROWLX_INITIAL_CANVAS__,
    }));
    assert.equal(testD.path, '/contact');
    assert.equal(testD.telemetry.activeScene, 'contact');
    assert.equal(testD.telemetry.destinationRoute, '/contact');
    assert.equal(testD.sameCanvas, true);
    results.testD = { ok: true, interrupted: testD.telemetry.interrupted, id: testD.telemetry.transitionId };

    // TEST E: Browser History Back / Forward
    await page.goBack();
    await waitForSettledScene(page, 'about');
    const backAbout = await page.evaluate(() => window.location.pathname);
    await page.goBack();
    await waitForSettledScene(page, 'markets');
    const backMarkets = await page.evaluate(() => window.location.pathname);
    await page.goForward();
    await waitForSettledScene(page, 'about');
    const fwdAbout = await page.evaluate(() => window.location.pathname);
    assert.equal(backAbout, '/about');
    assert.equal(backMarkets, '/markets');
    assert.equal(fwdAbout, '/about');
    results.testE = { ok: true, sequence: [backAbout, backMarkets, fwdAbout] };

    // TEST G: Return to `/` + full bidirectional scroll choreography
    await page.locator('header nav a[href="/"]').click();
    await waitForSettledScene(page, 'hero');
    const scrollPlan = ['hero', 'tokens', 'exchange', 'giftcards', 'markets', 'contact', 'site-footer'];
    const downScenes = [];
    for (const id of scrollPlan) {
      await page.evaluate((elId) => {
        document.getElementById(elId)?.scrollIntoView({ behavior: 'auto', block: 'start' });
      }, id);
      await page.waitForTimeout(380);
      const t = await page.evaluate(() => window.__PROWLX_SCENE_DIRECTOR__.activeScene);
      downScenes.push(t);
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(550);
    const revTop = await page.evaluate(() => ({
      scene: window.__PROWLX_SCENE_DIRECTOR__.activeScene,
      overflow: document.documentElement.scrollWidth > window.innerWidth,
      sameCanvas: document.querySelector('canvas') === window.__PROWLX_INITIAL_CANVAS__,
    }));
    assert.equal(downScenes[0], 'hero');
    assert.equal(downScenes[1], 'tokens');
    assert.equal(downScenes[downScenes.length - 1], 'footer');
    assert.equal(revTop.scene, 'hero');
    assert.equal(revTop.overflow, false);
    assert.equal(revTop.sameCanvas, true);
    results.testG = { ok: true, downScenes, revTopScene: revTop.scene };

    // TEST K: Repeated navigation stress check (12 hops)
    const hops = [
      ['/markets', 'markets'],
      ['/exchange', 'exchange'],
      ['/gift-cards', 'giftcards'],
      ['/about', 'about'],
      ['/terms', 'legal'],
      ['/privacy', 'legal'],
      ['/contact', 'contact'],
      ['/', 'hero'],
      ['/exchange', 'exchange'],
      ['/gift-cards', 'giftcards'],
      ['/markets', 'markets'],
      ['/', 'hero'],
    ];
    for (const [route, expected] of hops) {
      if (route === '/terms' || route === '/privacy') {
        await page.locator(`#site-footer a[href="${route}"]`).click();
      } else {
        await page.locator(`header nav a[href="${route}"]`).click();
      }
      await waitForSettledScene(page, expected);
    }
    const testK = await page.evaluate(() => ({
      canvasCount: document.querySelectorAll('canvas').length,
      sameCanvas: document.querySelector('canvas') === window.__PROWLX_INITIAL_CANVAS__,
      overflow: document.documentElement.scrollWidth > window.innerWidth,
    }));
    assert.equal(testK.canvasCount, 1);
    assert.equal(testK.sameCanvas, true);
    assert.equal(testK.overflow, false);
    assert.equal(consoleErrors.length, 0, `Console errors: ${consoleErrors.join('; ')}`);
    assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join('; ')}`);
    results.testK = { ok: true, hops: hops.length, ...testK };

    await context.close();

    // -----------------------------------------------------------------------
    // TEST F: Direct URL deep-link access without visiting Hero first
    // -----------------------------------------------------------------------
    const deepLinks = [
      ['/exchange', 'exchange'],
      ['/gift-cards', 'giftcards'],
      ['/markets', 'markets'],
      ['/about', 'about'],
      ['/contact', 'contact'],
      ['/terms', 'legal'],
      ['/privacy', 'legal'],
    ];
    const deepResults = [];
    for (const [path, expectedScene] of deepLinks) {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const p = await ctx.newPage();
      const errs = [];
      p.on('pageerror', (e) => errs.push(e.message));
      await p.goto(`${BASE_URL}${path}`, { waitUntil: 'domcontentloaded' });
      await p.waitForSelector('canvas', { timeout: 15000 });
      await waitForSettledScene(p, expectedScene);
      const snap = await p.evaluate(() => window.__PROWLX_SCENE_DIRECTOR__);
      assert.equal(snap.activeScene, expectedScene);
      assert.equal(snap.routeReady, true);
      assert.equal(errs.length, 0);
      deepResults.push({ path, scene: snap.activeScene, fov: snap.cameraFov });
      await ctx.close();
    }
    results.testF = { ok: true, deepResults };

    // -----------------------------------------------------------------------
    // TEST H: Mobile 390x844 Touch Navigation + Full-Viewport Canvas + Screenshots
    // -----------------------------------------------------------------------
    const mobileCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    const mPage = await mobileCtx.newPage();
    const mErrs = [];
    mPage.on('pageerror', (e) => mErrs.push(e.message));
    await mPage.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded' });
    await mPage.waitForSelector('canvas', { timeout: 15000 });
    await waitForSettledScene(mPage, 'hero');

    await mPage.locator('button[aria-label="Open navigation"]').tap();
    await mPage.waitForSelector('[role="dialog"][aria-label="Mobile navigation"]');
    await mPage.locator('[role="dialog"] a[href="/exchange"]').tap();
    await waitForSettledScene(mPage, 'exchange');
    await cdpScreenshot(mPage, '/app/applet/.tmp_diag/cont_390_exchange.png');

    await mPage.locator('button[aria-label="Open navigation"]').tap();
    await mPage.waitForSelector('[role="dialog"][aria-label="Mobile navigation"]');
    await mPage.locator('[role="dialog"] a[href="/gift-cards"]').tap();
    await waitForSettledScene(mPage, 'giftcards');
    await cdpScreenshot(mPage, '/app/applet/.tmp_diag/cont_390_giftcards.png');

    const mobileCheck = await mPage.evaluate(() => {
      const r = document.querySelector('canvas')?.getBoundingClientRect();
      return {
        overflow: document.documentElement.scrollWidth > window.innerWidth,
        canvasW: r ? Math.round(r.width) : 0,
        canvasH: r ? Math.round(r.height) : 0,
        drawerOpen: Boolean(document.querySelector('[role="dialog"][aria-label="Mobile navigation"]')),
        mode: window.__PROWLX_SCENE_DIRECTOR__.viewportMode,
      };
    });
    assert.equal(mobileCheck.overflow, false);
    assert.ok(mobileCheck.canvasW >= 389);
    assert.ok(mobileCheck.canvasH >= 843);
    assert.equal(mobileCheck.drawerOpen, false);
    assert.equal(mobileCheck.mode, 'mobile-portrait');
    assert.equal(mErrs.length, 0);
    results.testH = { ok: true, ...mobileCheck };
    await mobileCtx.close();

    // -----------------------------------------------------------------------
    // TEST I: Reduced Motion Fallback + Functional Navigation
    // -----------------------------------------------------------------------
    const rmCtx = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      reducedMotion: 'reduce',
    });
    const rmPage = await rmCtx.newPage();
    await rmPage.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded' });
    await rmPage.locator('header nav a[href="/exchange"]').click();
    await rmPage.waitForSelector('#prowlx-crypto-amount');
    await rmPage.locator('header nav a[href="/gift-cards"]').click();
    await rmPage.waitForSelector('#showroom-qty');
    const rmCheck = await rmPage.evaluate(() => ({
      canvasCount: document.querySelectorAll('canvas').length,
      path: window.location.pathname,
      title: document.title,
    }));
    assert.equal(rmCheck.canvasCount, 0);
    assert.equal(rmCheck.path, '/gift-cards');
    results.testI = { ok: true, ...rmCheck };
    await rmCtx.close();

    // -----------------------------------------------------------------------
    // TEST J: Simulated WebGL Failure + Commercial Workflow Integrity
    // -----------------------------------------------------------------------
    const noGlCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await noGlCtx.addInitScript(() => {
      HTMLCanvasElement.prototype.getContext = function () {
        return null;
      };
    });
    const glPage = await noGlCtx.newPage();
    const glErrs = [];
    glPage.on('pageerror', (e) => glErrs.push(e.message));
    await glPage.goto(`${BASE_URL}/exchange`, { waitUntil: 'domcontentloaded' });
    await glPage.fill('#prowlx-crypto-amount', '2');
    await glPage.locator('button[type="submit"]', { hasText: 'Request WhatsApp Quote' }).click();
    await glPage.waitForSelector('[role="dialog"]');
    const quoteDialogVisible = await glPage.locator('[role="dialog"]').isVisible();
    await glPage.locator('[role="dialog"] button', { hasText: 'Close' }).first().click();

    await glPage.locator('header nav a[href="/gift-cards"]').click();
    await glPage.waitForSelector('#showroom-qty');
    await glPage.locator('button[type="submit"]', { hasText: 'Request Purchase Quote' }).click();
    await glPage.waitForSelector('[role="dialog"]');
    const gcDialogVisible = await glPage.locator('[role="dialog"]').isVisible();

    assert.equal(quoteDialogVisible, true);
    assert.equal(gcDialogVisible, true);
    assert.equal(glErrs.length, 0);
    results.testJ = { ok: true, quoteDialogVisible, gcDialogVisible };
    await noGlCtx.close();

    console.log(JSON.stringify({ allPassed: true, results }, null, 2));
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
