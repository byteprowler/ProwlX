import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('/usr/local/share/bun-global/node_modules/playwright-core');

const BASE_URL = 'http://127.0.0.1:3000';
const EXEC_PATH =
  '/ms-playwright/chromium_headless_shell-1247/chrome-headless-shell-linux64/chrome-headless-shell';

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

async function captureFastPng(page, filename) {
  const cdp = await page.context().newCDPSession(page);
  const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join('/app/applet/.tmp_diag', filename), Buffer.from(data, 'base64'));
  await cdp.detach();
}

async function getCursorMode(page) {
  return page.evaluate(() => {
    const el = document.querySelector('[data-prowlx-cursor-mode]');
    return {
      present: Boolean(el),
      mode: el?.getAttribute('data-prowlx-cursor-mode') ?? null,
      rootClassReady: document.documentElement.classList.contains('prowlx-cursor-ready'),
      opacity: el ? window.getComputedStyle(el).opacity : null,
      label: el?.textContent?.trim() ?? '',
    };
  });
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
  const report = {};

  try {
    // =========================================================================
    // PART 1: DESKTOP FINE-POINTER INTERACTION TESTS A-F & I
    // =========================================================================
    const deskCtx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1,
      hasTouch: false,
      isMobile: false,
    });
    const page = await deskCtx.newPage();
    page.on('console', (m) => {
      if (m.type() === 'error') consoleErrors.push(`[desktop] ${m.text()}`);
    });
    page.on('pageerror', (e) => pageErrors.push(`[desktop] ${e.message}`));

    await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => Boolean(window.__PROWLX_SCENE_DIRECTOR__), {
      timeout: 25000,
    });
    await waitFrames(page, 12);

    // Screenshot 1: Desktop Hero
    await captureFastPng(page, 'after_1440_hero.png');

    // Test A: Contextual Pointer Transitions
    const testA = {};
    // Move to blank headline text -> default
    const h1Box = await page.locator('h1').first().boundingBox();
    await page.mouse.move(h1Box.x + 20, h1Box.y + 20);
    await waitFrames(page, 4);
    testA.overHeadline = await getCursorMode(page);

    // Move to Nav Link -> navigation
    const navLinkBox = await page.locator('header nav a[href="/exchange"]').boundingBox();
    await page.mouse.move(navLinkBox.x + navLinkBox.width / 2, navLinkBox.y + navLinkBox.height / 2);
    await waitFrames(page, 4);
    testA.overNav = await getCursorMode(page);

    // Test D: Hero CTAs (Explore Assets & Gift Card Showroom) - Stationary Hitbox + Independent Pills
    const exploreBtn = page.locator('button:has-text("Explore Assets")');
    const showroomLink = page.locator('a:has-text("Gift Card Showroom")');
    const exploreBoxBefore = await exploreBtn.boundingBox();
    const showroomBoxBefore = await showroomLink.boundingBox();

    // Verify independent placement (separate horizontal elements, no overlap)
    const ctaGap = showroomBoxBefore.x - (exploreBoxBefore.x + exploreBoxBefore.width);

    // Hover near right edge of Explore Assets -> cursor becomes cta ("Explore") + hitbox unchanged
    await page.mouse.move(
      exploreBoxBefore.x + exploreBoxBefore.width * 0.85,
      exploreBoxBefore.y + exploreBoxBefore.height * 0.75
    );
    await waitFrames(page, 5);
    const cursorOverExplore = await getCursorMode(page);
    const exploreBoxHover = await exploreBtn.boundingBox();
    const exploreInnerTransform = await exploreBtn.locator('span').first().evaluate((el) => el.style.transform);

    // Hover Showroom CTA
    await page.mouse.move(
      showroomBoxBefore.x + showroomBoxBefore.width * 0.85,
      showroomBoxBefore.y + showroomBoxBefore.height * 0.5
    );
    await waitFrames(page, 5);
    const cursorOverShowroom = await getCursorMode(page);

    // Leave both CTAs
    await page.mouse.move(h1Box.x + 20, h1Box.y + 20);
    await waitFrames(page, 6);
    const exploreInnerReset = await exploreBtn.locator('span').first().evaluate((el) => el.style.transform);

    testA.overExplore = cursorOverExplore;
    testA.overShowroom = cursorOverShowroom;
    report.testD_heroCtas = {
      independentCtaGapPx: Number(ctaGap.toFixed(1)),
      hitboxStationaryDx: Math.abs(exploreBoxHover.x - exploreBoxBefore.x),
      hitboxStationaryDy: Math.abs(exploreBoxHover.y - exploreBoxBefore.y),
      innerDisplacedOnHover: exploreInnerTransform,
      innerResetOnLeave: exploreInnerReset,
    };

    // Scroll to #tokens -> StageGestureSurface drag-ready -> dragging -> release
    await page.evaluate(() => document.querySelector('#tokens')?.scrollIntoView({ behavior: 'instant', block: 'center' }));
    await waitFrames(page, 12);
    await captureFastPng(page, 'after_1440_tokens.png');

    const stageBox = await page.locator('#tokens [data-cursor="drag-ready"]').boundingBox();
    await page.mouse.move(stageBox.x + stageBox.width / 2, stageBox.y + 80);
    await waitFrames(page, 4);
    testA.overStage = await getCursorMode(page);

    await page.mouse.down();
    await page.mouse.move(stageBox.x + stageBox.width / 2 + 45, stageBox.y + 80);
    await waitFrames(page, 4);
    testA.duringDrag = await getCursorMode(page);
    const duringDragTelemetry = await page.evaluate(() => window.__PROWLX_SCENE_DIRECTOR__);
    testA.dragTelemetryActive = Boolean(duringDragTelemetry?.draggedAsset);

    // Test C: Interrupt active drag with scroll
    await page.evaluate(() => window.scrollBy(0, 320));
    await waitFrames(page, 6);
    await page.mouse.up();
    await waitFrames(page, 4);
    const afterScrollInterrupt = await page.evaluate(() => window.__PROWLX_SCENE_DIRECTOR__);
    report.testC_dragInterrupt = {
      clearedDraggedAsset: afterScrollInterrupt?.draggedAsset === null,
      cursorAfterInterrupt: (await getCursorMode(page)).mode,
    };

    // Test F: Form Inputs inside Exchange Terminal restore native cursor & handle validation
    await page.evaluate(() => document.querySelector('#exchange')?.scrollIntoView({ behavior: 'instant', block: 'center' }));
    await waitFrames(page, 10);
    await captureFastPng(page, 'after_1440_exchange.png');

    const amountInput = page.locator('#prowlx-crypto-amount');
    const amtBox = await amountInput.boundingBox();
    await page.mouse.move(amtBox.x + amtBox.width / 2, amtBox.y + amtBox.height / 2);
    await waitFrames(page, 4);
    testA.overFormInput = await getCursorMode(page);

    // Check disabled NGN input (when manual/proxy P2P rates not configured)
    const ngnInput = page.locator('#prowlx-ngn-reference');
    const isNgnDisabled = await ngnInput.isDisabled();
    if (isNgnDisabled) {
      const ngnBox = await ngnInput.boundingBox();
      await page.mouse.move(ngnBox.x + ngnBox.width / 2, ngnBox.y + ngnBox.height / 2);
      await waitFrames(page, 4);
      testA.overDisabledInput = await getCursorMode(page);
    }

    // Focus & type out-of-range vs valid value + toggle Sell/Buy tab
    await amountInput.fill('9999999');
    await waitFrames(page, 3);
    const invalidBadgeVisible = await page.locator('#exchange :text("Check range")').isVisible();
    await amountInput.fill('1');
    await waitFrames(page, 3);
    const validBadgeVisible = await page.locator('#exchange :text("Valid")').isVisible();

    await page.locator('#exchange [role="tab"]:has-text("Buy Crypto")').click();
    await waitFrames(page, 6);
    const buyHeading = await page.locator('#exchange h2').nth(1).textContent();

    // Test QuotePreviewModal opens cleanly on submit
    await page.locator('#exchange button[type="submit"]').click();
    await waitFrames(page, 6);
    const quoteModalVisible = await page.locator('[role="dialog"][aria-labelledby="quote-modal-title"]').isVisible();
    if (quoteModalVisible) {
      await page.locator('button[aria-label="Close quote preview"]').click();
      await waitFrames(page, 4);
    }

    // Check Footer navigation link + external target handling
    await page.evaluate(() => document.querySelector('#site-footer')?.scrollIntoView({ behavior: 'instant', block: 'center' }));
    await waitFrames(page, 8);
    const footerLinkBox = await page.locator('#site-footer a[href="/exchange"]').first().boundingBox();
    if (footerLinkBox) {
      await page.mouse.move(footerLinkBox.x + footerLinkBox.width / 2, footerLinkBox.y + footerLinkBox.height / 2);
      await waitFrames(page, 4);
      testA.overFooterNavLink = await getCursorMode(page);
    }

    const extCount = await page.locator('#site-footer a[target="_blank"]').count();
    if (extCount > 0) {
      const extBox = await page.locator('#site-footer a[target="_blank"]').first().boundingBox();
      await page.mouse.move(extBox.x + extBox.width / 2, extBox.y + extBox.height / 2);
      await waitFrames(page, 4);
      testA.overExternalLink = await getCursorMode(page);
    } else {
      // Verify ContextCursor resolves target="_blank" external mode cleanly on real anchor DOM semantics
      await page.evaluate(() => {
        const a = document.createElement('a');
        a.id = '__test_ext_link';
        a.href = 'https://wa.me/test';
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.dataset.cursor = 'external';
        a.dataset.cursorLabel = 'Open';
        a.textContent = 'External Test';
        a.style.position = 'fixed';
        a.style.left = '20px';
        a.style.top = '120px';
        a.style.zIndex = '9999';
        a.style.padding = '8px 12px';
        document.body.appendChild(a);
      });
      const testExtBox = await page.locator('#__test_ext_link').boundingBox();
      await page.mouse.move(testExtBox.x + testExtBox.width / 2, testExtBox.y + testExtBox.height / 2);
      await waitFrames(page, 4);
      testA.overExternalLink = await getCursorMode(page);
      await page.evaluate(() => document.getElementById('__test_ext_link')?.remove());
    }

    report.testA_cursorStates = testA;
    report.testF_forms = {
      nativeCursorRestoredInInput:
        testA.overFormInput.mode === 'native-form' && testA.overFormInput.rootClassReady === false,
      disabledCursorActiveOnDisabledInput: isNgnDisabled ? testA.overDisabledInput?.mode === 'disabled' : 'skipped_rates_enabled',
      invalidBadgeVisible,
      validBadgeVisible,
      buyHeading: buyHeading?.trim(),
      quoteModalVisible,
    };

    // Test B & Test E: Route navigation clears hover/drag & SceneDirector handles routes + bidirectional sweep
    await page.mouse.move(h1Box.x + 20, h1Box.y + 20);
    await page.locator('header nav a[href="/contact"]').click();
    await waitFrames(page, 10);
    const contactPath = new URL(page.url()).pathname;
    const contactTopicBox = await page.locator('#contact-topic').boundingBox();
    await page.locator('#contact-topic').selectOption('Large Block / Custom Order');
    await page.locator('form button[type="submit"]').click();
    await waitFrames(page, 3);
    const contactErrorVisible = await page.locator('#contact-message-error').isVisible();

    await page.locator('header nav a[href="/"]').click();
    await waitFrames(page, 10);
    const backHomeCursor = await getCursorMode(page);
    report.testE_routes = {
      navigatedToContact: contactPath === '/contact',
      contactTopicSelectWorks: Boolean(contactTopicBox),
      contactValidationShown: contactErrorVisible,
      returnedHomeCursorMode: backHomeCursor.mode,
    };

    // Test I: SceneDirector bidirectional regression & rapid reset
    await page.evaluate(() => window.scrollTo(0, 0));
    await waitFrames(page, 8);
    const sections = ['#universe', '#tokens', '#exchange', '#giftcards', '#markets', '#contact', '#site-footer'];
    const expected = ['hero', 'tokens', 'exchange', 'giftcards', 'markets', 'contact', 'footer'];
    const fwd = [];
    for (let i = 0; i < sections.length; i++) {
      if (i === 0) await page.evaluate(() => window.scrollTo(0, 0));
      else await page.evaluate((s) => document.querySelector(s)?.scrollIntoView({ behavior: 'instant', block: 'center' }), sections[i]);
      await waitFrames(page, 9);
      const t = await page.evaluate(() => window.__PROWLX_SCENE_DIRECTOR__);
      fwd.push({ expected: expected[i], got: t?.activeScene });
    }
    const rev = [];
    for (let i = sections.length - 1; i >= 0; i--) {
      if (i === 0) await page.evaluate(() => window.scrollTo(0, 0));
      else await page.evaluate((s) => document.querySelector(s)?.scrollIntoView({ behavior: 'instant', block: 'center' }), sections[i]);
      await waitFrames(page, 9);
      const t = await page.evaluate(() => window.__PROWLX_SCENE_DIRECTOR__);
      rev.push({ expected: expected[i], got: t?.activeScene });
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    await waitFrames(page, 10);
    const heroAfterReset = await page.evaluate(() => window.__PROWLX_SCENE_DIRECTOR__);
    report.testI_sceneDirector = {
      forwardAllMatched: fwd.every((x) => x.expected === x.got),
      reverseAllMatched: rev.every((x) => x.expected === x.got),
      rapidHeroReset: heroAfterReset?.activeScene === 'hero' && heroAfterReset?.transitionProgress === 0,
    };

    // Multi-viewport responsive check on Desktop + Tablet sizes
    const viewports = [
      { name: '320x568', width: 320, height: 568 },
      { name: '375x667', width: 375, height: 667 },
      { name: '390x844', width: 390, height: 844 },
      { name: '414x896', width: 414, height: 896 },
      { name: '768x1024', width: 768, height: 1024 },
      { name: '1024x768', width: 1024, height: 768 },
      { name: '1280x800', width: 1280, height: 800 },
      { name: '1440x900', width: 1440, height: 900 },
      { name: '1920x1080', width: 1920, height: 1080 },
      { name: '844x390_land', width: 844, height: 390 },
      { name: '667x375_land', width: 667, height: 375 },
    ];
    const responsiveAudit = [];
    for (const vp of viewports) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await waitFrames(page, 6);
      const metrics = await page.evaluate(() => {
        const canvas = document.querySelector('canvas');
        const cRect = canvas?.getBoundingClientRect();
        return {
          overflowX: document.documentElement.scrollWidth - window.innerWidth,
          canvasW: cRect ? Math.round(cRect.width) : 0,
          canvasH: cRect ? Math.round(cRect.height) : 0,
          innerW: window.innerWidth,
          innerH: window.innerHeight,
        };
      });
      responsiveAudit.push({ viewport: vp.name, ...metrics });
    }
    report.responsiveAudit = responsiveAudit;

    await deskCtx.close();

    // =========================================================================
    // PART 2: MOBILE TOUCH DEVICE CHECK (TEST G)
    // =========================================================================
    const mobCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      hasTouch: true,
      isMobile: true,
    });
    const mobPage = await mobCtx.newPage();
    mobPage.on('console', (m) => {
      if (m.type() === 'error') consoleErrors.push(`[mobile] ${m.text()}`);
    });
    mobPage.on('pageerror', (e) => pageErrors.push(`[mobile] ${e.message}`));

    await mobPage.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
    await mobPage.waitForFunction(() => Boolean(window.__PROWLX_SCENE_DIRECTOR__), {
      timeout: 25000,
    });
    await waitFrames(mobPage, 10);

    // Simulate real touch tap on mobile
    await mobPage.touchscreen.tap(180, 320);
    await waitFrames(mobPage, 4);
    const mobCursor = await getCursorMode(mobPage);
    await captureFastPng(mobPage, 'after_390_hero.png');

    // Open mobile drawer & capture
    await mobPage.locator('button[aria-label="Open navigation"]').click();
    await waitFrames(mobPage, 6);
    const drawerVisible = await mobPage.locator('[role="dialog"][aria-label="Mobile navigation"]').isVisible();
    await captureFastPng(mobPage, 'after_390_menu.png');

    // Navigate via mobile drawer to Gift Cards
    await mobPage.locator('[role="dialog"] a[href="/gift-cards"]').click();
    await waitFrames(mobPage, 8);
    const giftCardsPath = new URL(mobPage.url()).pathname;
    const mobOverflow = await mobPage.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );

    report.testG_touchDevice = {
      customCursorDisabledOnTouch: !mobCursor.present && !mobCursor.rootClassReady,
      mobileDrawerOpened: drawerVisible,
      navigatedFromDrawerToGiftCards: giftCardsPath === '/gift-cards',
      mobileOverflowX: mobOverflow,
    };

    await mobCtx.close();

    // =========================================================================
    // PART 3: REDUCED MOTION CHECK (TEST H)
    // =========================================================================
    const redCtx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      reducedMotion: 'reduce',
    });
    const redPage = await redCtx.newPage();
    redPage.on('console', (m) => {
      if (m.type() === 'error') consoleErrors.push(`[reduced] ${m.text()}`);
    });
    redPage.on('pageerror', (e) => pageErrors.push(`[reduced] ${e.message}`));

    await redPage.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
    await redPage.waitForTimeout(1200);
    const heroHeadingVisible = await redPage.locator('h1').isVisible();
    const canvasCount = await redPage.locator('canvas').count();
    await redPage.locator('header nav a[href="/markets"]').click();
    await redPage.waitForTimeout(400);
    const marketsNavigated = new URL(redPage.url()).pathname === '/markets';
    report.testH_reducedMotion = {
      heroHeadingVisible,
      fallbackActiveNoWebGL: canvasCount === 0,
      marketsNavigated,
    };
    await redCtx.close();

    report.consoleErrors = consoleErrors;
    report.pageErrors = pageErrors;
    console.log(JSON.stringify(report, null, 2));
  } finally {
    await browser.close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
