import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('/usr/local/share/bun-global/node_modules/playwright-core');

const BASE_URL = 'http://127.0.0.1:3000';
const EXEC_PATH = '/ms-playwright/chromium_headless_shell-1247/chrome-headless-shell-linux64/chrome-headless-shell';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitFrames(page, frames = 8) {
  await page.evaluate(
    (n) =>
      new Promise((resolve) => {
        let count = 0;
        const step = () => {
          count += 1;
          if (count >= n) resolve();
          else requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }),
    frames
  );
}

async function getTelemetry(page) {
  return page.evaluate(() => window.__PROWLX_SCENE_DIRECTOR__ || null);
}

async function snap(page, filePath) {
  const cdp = await page.context().newCDPSession(page);
  const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
  await import('node:fs/promises').then((fs) =>
    fs.writeFile(filePath, Buffer.from(data, 'base64'))
  );
  await cdp.detach();
}

async function main() {
  const browser = await chromium.launch({
    executablePath: EXEC_PATH,
    args: [
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      '--no-sandbox',
    ],
  });

  const consoleErrors = [];
  const pageErrors = [];
  const results = {};

  try {
    // =========================================================================
    // PART 1: DESKTOP BIDIRECTIONAL CHOREOGRAPHY TESTS A - G (1440x900)
    // =========================================================================
    const deskCtx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1,
    });
    const page = await deskCtx.newPage();
    page.on('console', (m) => {
      if (m.type() === 'error') consoleErrors.push(`[desktop] ${m.text()}`);
    });
    page.on('pageerror', (e) => pageErrors.push(`[desktop] ${e.message}`));

    await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => Boolean(window.__PROWLX_SCENE_DIRECTOR__), { timeout: 20000 });
    await waitFrames(page, 14);
    await snap(page, '.tmp_diag/after_1440_hero.png');

    // Confirm production overlay is OFF by default without ?sceneDebug=1
    const debugOverlayDefault = await page.locator('aside[aria-label="Development scene director telemetry"]').count();
    results.debugOverlayHiddenByDefault = debugOverlayDefault === 0;

    // Test A: Slow Forward & Slow Reverse Scroll across every section
    const sections = ['#universe', '#tokens', '#exchange', '#giftcards', '#markets', '#contact', '#site-footer'];
    const expectedScenes = ['hero', 'tokens', 'exchange', 'giftcards', 'markets', 'contact', 'footer'];
    const forwardLog = [];

    for (let i = 0; i < sections.length; i++) {
      await page.evaluate((sel) => {
        const el = document.querySelector(sel);
        if (el) el.scrollIntoView({ behavior: 'instant', block: 'center' });
      }, sections[i]);
      if (i === 0) await page.evaluate(() => window.scrollTo(0, 0));
      await waitFrames(page, 18);
      const t = await getTelemetry(page);
      forwardLog.push({ target: expectedScenes[i], got: t?.activeScene, dir: t?.scrollDirection, tProg: t?.transitionProgress });
    }

    const reverseLog = [];
    for (let i = sections.length - 1; i >= 0; i--) {
      if (i === 0) {
        await page.evaluate(() => window.scrollTo(0, 0));
      } else {
        await page.evaluate((sel) => {
          const el = document.querySelector(sel);
          if (el) el.scrollIntoView({ behavior: 'instant', block: 'center' });
        }, sections[i]);
      }
      await waitFrames(page, 18);
      const t = await getTelemetry(page);
      reverseLog.push({ target: expectedScenes[i], got: t?.activeScene, dir: t?.scrollDirection, tProg: t?.transitionProgress });
    }
    await snap(page, '.tmp_diag/after_1440_reverse_hero.png');

    results.testA = {
      forwardAllMatched: forwardLog.every((x) => x.target === x.got),
      reverseAllMatched: reverseLog.every((x) => x.target === x.got),
      forwardLog,
      reverseLog,
    };

    // Test B: Rapid Hero -> Footer -> Immediate back to Hero
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await waitFrames(page, 12);
    const rapidBottom = await getTelemetry(page);
    await page.evaluate(() => window.scrollTo(0, 0));
    await waitFrames(page, 14);
    const rapidTop = await getTelemetry(page);
    results.testB = {
      bottomScene: rapidBottom?.activeScene,
      restoredHeroScene: rapidTop?.activeScene,
      restoredProgress: rapidTop?.transitionProgress,
      passed:
        (rapidBottom?.activeScene === 'footer' || rapidBottom?.activeScene === 'contact') &&
        rapidTop?.activeScene === 'hero' &&
        rapidTop?.transitionProgress === 0,
    };

    // Test C: Showroom State Persistence across reverse scroll
    await page.evaluate(() => document.querySelector('#giftcards')?.scrollIntoView({ behavior: 'instant', block: 'center' }));
    await waitFrames(page, 14);
    await page.locator('#giftcards button:has-text("Steam")').first().click();
    await page.locator('#giftcards button[aria-label="Rotate gift card right"]').first().click();
    await page.locator('#giftcards button:has-text("Flip")').first().click();
    await waitFrames(page, 14);
    await snap(page, '.tmp_diag/after_1440_giftcards.png');
    const midGift = await getTelemetry(page);

    // Scroll down to contact/footer
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await waitFrames(page, 14);
    // Scroll back UP to giftcards
    await page.evaluate(() => document.querySelector('#giftcards')?.scrollIntoView({ behavior: 'instant', block: 'center' }));
    await waitFrames(page, 16);
    const returnGift = await getTelemetry(page);
    const frontBtnVisible = await page.locator('#giftcards button:has-text("View Front"), #giftcards button:has-text("Front")').count();
    results.testC = {
      selectedBefore: midGift?.selectedCardId,
      selectedAfterReturn: returnGift?.selectedCardId,
      sceneAfterReturn: returnGift?.activeScene,
      flippedPreserved: frontBtnVisible > 0,
      passed:
        midGift?.selectedCardId === 'steam' &&
        returnGift?.selectedCardId === 'steam' &&
        returnGift?.activeScene === 'giftcards' &&
        frontBtnVisible > 0,
    };

    // Test D: Token selection continuity (#tokens -> /exchange -> back to / #tokens)
    await page.evaluate(() => document.querySelector('#tokens')?.scrollIntoView({ behavior: 'instant', block: 'center' }));
    await waitFrames(page, 14);
    await page.locator('#tokens button:has-text("SOL")').first().click();
    await waitFrames(page, 10);
    await page.locator('header nav a[href="/exchange"]').first().click();
    await waitFrames(page, 20);
    const exchangeTele = await getTelemetry(page);
    await page.locator('header nav a[href="/"]').first().click();
    await waitFrames(page, 16);
    await page.evaluate(() => document.querySelector('#tokens')?.scrollIntoView({ behavior: 'instant', block: 'center' }));
    await waitFrames(page, 16);
    const backTokensTele = await getTelemetry(page);
    results.testD = {
      exchangeScene: exchangeTele?.activeScene,
      exchangeAsset: exchangeTele?.selectedAsset,
      backHomeScene: backTokensTele?.activeScene,
      backHomeAsset: backTokensTele?.selectedAsset,
      passed:
        exchangeTele?.activeScene === 'exchange' &&
        exchangeTele?.selectedAsset === 'SOL' &&
        backTokensTele?.activeScene === 'tokens' &&
        backTokensTele?.selectedAsset === 'SOL',
    };

    // Test E: Rapid mid-transition reversal across #tokens <-> #exchange and #exchange <-> #giftcards
    const boundaryY = await page.evaluate(() => {
      const t = document.querySelector('#tokens').getBoundingClientRect();
      const e = document.querySelector('#exchange').getBoundingClientRect();
      return window.scrollY + (t.bottom + e.top) * 0.5 - window.innerHeight * 0.45;
    });
    let maxActiveTransitions = 0;
    const revSamples = [];
    for (const offset of [-180, -40, 20, 90, -10, -140, 140, 0]) {
      await page.evaluate((y) => window.scrollTo(0, Math.max(0, y)), boundaryY + offset);
      await waitFrames(page, 4);
      const t = await getTelemetry(page);
      if (t) {
        maxActiveTransitions = Math.max(maxActiveTransitions, t.activeTransitionCount);
        revSamples.push(`${t.fromScene}->${t.toScene}:${t.transitionProgress.toFixed(2)}`);
      }
    }
    results.testE = {
      maxActiveTransitions,
      revSamples,
      passed: maxActiveTransitions <= 1 && revSamples.length > 0,
    };

    // Test F: Direct route navigation & browser Back/Forward
    const routeExpect = [
      ['/exchange', 'exchange'],
      ['/gift-cards', 'giftcards'],
      ['/markets', 'markets'],
      ['/about', 'about'],
      ['/contact', 'contact'],
      ['/faq', 'about'],
      ['/terms', 'legal'],
      ['/privacy', 'legal'],
      ['/unknown-route', 'legal'],
    ];
    const routeChecks = [];
    for (const [path, expected] of routeExpect) {
      await page.goto(`${BASE_URL}${path}`, { waitUntil: 'domcontentloaded' });
      await waitFrames(page, 14);
      const t = await getTelemetry(page);
      routeChecks.push({ path, expected, got: t?.activeScene, route: t?.route });
    }
    await page.goBack();
    await waitFrames(page, 14);
    const afterBack = await getTelemetry(page);
    await page.goForward();
    await waitFrames(page, 14);
    const afterFwd = await getTelemetry(page);
    results.testF = {
      allRoutesMatched: routeChecks.every((r) => r.expected === r.got && r.route === r.path),
      backRoute: afterBack?.route,
      forwardRoute: afterFwd?.route,
      passed:
        routeChecks.every((r) => r.expected === r.got && r.route === r.path) &&
        afterBack?.route === '/privacy' &&
        afterFwd?.route === '/unknown-route',
    };

    // Test G: Page reload while scrolled mid-page + ?sceneDebug=1 dev overlay check
    await page.goto(`${BASE_URL}/?sceneDebug=1`, { waitUntil: 'domcontentloaded' });
    await waitFrames(page, 14);
    const debugOverlayVisible = await page.locator('aside[aria-label="Development scene director telemetry"]').count();
    await page.evaluate(() => {
      document.querySelector('#giftcards')?.scrollIntoView({ behavior: 'instant', block: 'center' });
    });
    await waitFrames(page, 12);
    const preReloadScroll = await page.evaluate(() => window.scrollY);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await waitFrames(page, 18);
    const postReloadScroll = await page.evaluate(() => window.scrollY);
    const postReloadTele = await getTelemetry(page);
    results.testG = {
      debugOverlayVisible: debugOverlayVisible === 1,
      preReloadScroll,
      postReloadScroll,
      postReloadScene: postReloadTele?.activeScene,
      passed:
        debugOverlayVisible === 1 &&
        postReloadScroll > 500 &&
        postReloadTele?.activeScene === 'giftcards',
    };

    await deskCtx.close();

    // =========================================================================
    // PART 2: MOBILE DRAWER, SHOWROOM SHEET, TOUCH SCROLL & TEST H (390 & 320)
    // =========================================================================
    for (const vp of [
      { width: 390, height: 844, tag: '390' },
      { width: 320, height: 568, tag: '320' },
    ]) {
      const mCtx = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        deviceScaleFactor: 2,
        hasTouch: true,
        isMobile: true,
      });
      const mPage = await mCtx.newPage();
      mPage.on('console', (m) => {
        if (m.type() === 'error') consoleErrors.push(`[mobile-${vp.tag}] ${m.text()}`);
      });
      mPage.on('pageerror', (e) => pageErrors.push(`[mobile-${vp.tag}] ${e.message}`));

      await mPage.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
      await mPage.waitForFunction(() => Boolean(window.__PROWLX_SCENE_DIRECTOR__), { timeout: 20000 });
      await waitFrames(mPage, 14);
      await snap(mPage, `.tmp_diag/after_${vp.tag}_hero.png`);

      // Bidirectional scroll on mobile
      await mPage.evaluate(() => document.querySelector('#giftcards')?.scrollIntoView({ behavior: 'instant', block: 'center' }));
      await waitFrames(mPage, 14);
      const mobGift = await getTelemetry(mPage);
      await mPage.evaluate(() => window.scrollTo(0, 0));
      await waitFrames(mPage, 14);
      const mobHeroBack = await getTelemetry(mPage);

      // Mobile Navigation Drawer tests
      const menuBtn = mPage.locator('button[aria-label="Open navigation"]');
      await menuBtn.click();
      await waitFrames(mPage, 12);
      await snap(mPage, `.tmp_diag/after_${vp.tag}_menu.png`);

      const bodyOverflowOpen = await mPage.evaluate(() => document.body.style.overflow);
      await mPage.keyboard.press('Escape');
      await waitFrames(mPage, 10);
      const drawerAfterEsc = await mPage.locator('[role="dialog"][aria-label="Mobile navigation"]').count();
      const bodyOverflowClosed = await mPage.evaluate(() => document.body.style.overflow);

      // Test every route in mobile drawer
      const routeResults = [];
      for (const [label, expectedPath] of [
        ['Exchange', '/exchange'],
        ['Gift Cards', '/gift-cards'],
        ['Markets', '/markets'],
        ['About', '/about'],
        ['Contact', '/contact'],
        ['Universe', '/'],
      ]) {
        await mPage.locator('button[aria-label="Open navigation"]').click();
        await waitFrames(mPage, 8);
        await mPage.locator(`nav[aria-label="Mobile routes"] a:has-text("${label}")`).click();
        await waitFrames(mPage, 12);
        const curPath = new URL(mPage.url()).pathname;
        const drawerCount = await mPage.locator('[role="dialog"][aria-label="Mobile navigation"]').count();
        routeResults.push({ label, expectedPath, curPath, drawerClosed: drawerCount === 0 });
      }

      // Test Start Trade button in mobile drawer
      await mPage.locator('button[aria-label="Open navigation"]').click();
      await waitFrames(mPage, 8);
      await mPage.locator('[role="dialog"][aria-label="Mobile navigation"] button:has-text("Start Trade")').click();
      await waitFrames(mPage, 12);
      const startTradePath = new URL(mPage.url()).pathname;

      // Test ProwlX Home logo inside mobile drawer
      await mPage.locator('button[aria-label="Open navigation"]').click();
      await waitFrames(mPage, 8);
      await mPage.locator('[role="dialog"][aria-label="Mobile navigation"] a[aria-label="ProwlX Home"]').click();
      await waitFrames(mPage, 12);
      const logoHomePath = new URL(mPage.url()).pathname;

      results[`mobile_${vp.tag}`] = {
        mobGiftScene: mobGift?.activeScene,
        mobHeroBackScene: mobHeroBack?.activeScene,
        bodyOverflowLocked: bodyOverflowOpen === 'hidden',
        escClosedDrawer: drawerAfterEsc === 0 && bodyOverflowClosed !== 'hidden',
        allDrawerRoutesWorked: routeResults.every((r) => r.curPath === r.expectedPath && r.drawerClosed),
        startTradeWorked: startTradePath === '/exchange',
        logoHomeWorked: logoHomePath === '/',
      };

      // Mobile Gift Card Showroom Bottom Sheet checks (390)
      if (vp.tag === '390') {
        await mPage.goto(`${BASE_URL}/gift-cards`, { waitUntil: 'domcontentloaded' });
        await mPage.waitForFunction(() => Boolean(window.__PROWLX_SCENE_DIRECTOR__), { timeout: 20000 });
        await waitFrames(mPage, 14);
        await snap(mPage, '.tmp_diag/after_390_giftcards.png');

        const sheetCollapsedH = await mPage.evaluate(() => {
          const toggle = document.querySelector('button[aria-label*="Expand card configuration"]');
          return toggle?.closest('div.fixed, section, div.rounded-3xl, div.rounded-t-3xl')?.getBoundingClientRect().height ?? 0;
        });

        await mPage.locator('button[aria-label*="Expand card configuration"]').click();
        await waitFrames(mPage, 12);
        await snap(mPage, '.tmp_diag/after_390_giftcards_expanded.png');

        const sheetExpandedH = await mPage.evaluate(() => {
          const toggle = document.querySelector('button[aria-label*="Collapse card configuration"]');
          return toggle?.closest('div.fixed, section, div.rounded-3xl, div.rounded-t-3xl')?.getBoundingClientRect().height ?? 0;
        });

        results.mobileGiftCardSheet = {
          sheetCollapsedH,
          sheetExpandedH,
          collapsedCompact: sheetCollapsedH > 0 && sheetCollapsedH <= 68,
          expandedBounded: sheetExpandedH <= vp.height * 0.78,
        };
      }

      await mCtx.close();
    }

    // =========================================================================
    // PART 3: FULL 13-VIEWPORT + REDUCED-MOTION BOUNDARY AUDIT
    // =========================================================================
    const matrix = [
      [320, 568, '320x568'],
      [360, 740, '360x740'],
      [375, 667, '375x667'],
      [390, 844, '390x844'],
      [414, 896, '414x896'],
      [430, 932, '430x932'],
      [768, 1024, '768x1024'],
      [1024, 768, '1024x768'],
      [1280, 720, '1280x720'],
      [1440, 900, '1440x900'],
      [1920, 1080, '1920x1080'],
      [844, 390, '844x390-landscape'],
      [667, 375, '667x375-landscape'],
    ];

    const matrixResults = [];
    for (const [width, height, label] of matrix) {
      const ctx = await browser.newContext({
        viewport: { width, height },
        deviceScaleFactor: 1,
      });
      const vpPage = await ctx.newPage();
      await vpPage.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
      await waitFrames(vpPage, 10);
      const check = await vpPage.evaluate(() => {
        const canvas = document.querySelector('canvas');
        const cRect = canvas ? canvas.getBoundingClientRect() : null;
        return {
          overflowX: document.documentElement.scrollWidth > window.innerWidth,
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          canvasMatches:
            !!cRect &&
            Math.abs(cRect.width - window.innerWidth) <= 1 &&
            Math.abs(cRect.height - window.innerHeight) <= 1,
        };
      });
      matrixResults.push({ label, ...check });
      await ctx.close();
    }

    // Reduced motion check
    const rmCtx = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      reducedMotion: 'reduce',
    });
    const rmPage = await rmCtx.newPage();
    await rmPage.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
    await waitFrames(rmPage, 10);
    const rmCheck = await rmPage.evaluate(() => ({
      overflowX: document.documentElement.scrollWidth > window.innerWidth,
      fallbackActive: !document.querySelector('canvas'),
      journeyStepsVisible: document.querySelectorAll('#markets button').length,
    }));
    await rmCtx.close();

    results.viewportMatrixAllPassed = matrixResults.every((r) => !r.overflowX && r.canvasMatches);
    results.matrixResults = matrixResults;
    results.reducedMotionCheck = rmCheck;
    results.consoleErrors = consoleErrors;
    results.pageErrors = pageErrors;

    console.log(JSON.stringify(results, null, 2));
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
