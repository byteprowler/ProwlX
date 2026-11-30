import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('/usr/local/share/bun-global/node_modules/playwright-core');

const BASE_URL = 'http://127.0.0.1:3000';
const EXEC_PATH =
  '/ms-playwright/chromium_headless_shell-1247/chrome-headless-shell-linux64/chrome-headless-shell';

async function waitFrames(page, frames = 16) {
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

async function capturePng(page, filename) {
  const cdp = await page.context().newCDPSession(page);
  const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join('/app/applet/.tmp_diag', filename), Buffer.from(data, 'base64'));
  await cdp.detach();
}

function attachPreserveDrawingBuffer(context) {
  return context.addInitScript(() => {
    const origGetContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, attrs) {
      if (type === 'webgl2' || type === 'webgl' || type === 'experimental-webgl') {
        return origGetContext.call(this, type, {
          ...(attrs || {}),
          preserveDrawingBuffer: true,
        });
      }
      return origGetContext.call(this, type, attrs);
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
  const consoleWarnings = [];
  const pageErrors = [];
  const httpErrors = [];
  const report = {};

  try {
    // 1. Desktop 1440x900
    const deskCtx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1,
    });
    await attachPreserveDrawingBuffer(deskCtx);

    const page = await deskCtx.newPage();
    page.on('console', (m) => {
      if (m.type() === 'error') consoleErrors.push(`[desktop] ${m.text()}`);
      if (m.type() === 'warning' && m.text().includes('THREE.')) {
        consoleWarnings.push(`[desktop] ${m.text()}`);
      }
    });
    page.on('pageerror', (e) => pageErrors.push(`[desktop] ${e.message}`));
    page.on('response', (res) => {
      if (res.status() >= 400) httpErrors.push(`${res.status()} ${res.url()}`);
    });

    await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => Boolean(window.__PROWLX_SCENE_DIRECTOR__?.renderingMetrics), {
      timeout: 25000,
    });
    await waitFrames(page, 20);
    await capturePng(page, 'm071_1440_hero.png');
    report.desktopHeroMetrics = await page.evaluate(
      () => window.__PROWLX_SCENE_DIRECTOR__.renderingMetrics
    );

    // Tokens Stage -> BTC, ETH, SOL, USDT, BNB, USDC close-ups
    await page.evaluate(() => {
      document.getElementById('tokens')?.scrollIntoView({ behavior: 'instant', block: 'center' });
    });
    await waitFrames(page, 18);
    await page.locator('#tokens button', { hasText: /^BTC$/ }).first().click();
    await waitFrames(page, 18);
    await capturePng(page, 'm071_1440_btc.png');

    await page.locator('#tokens button', { hasText: /^ETH$/ }).first().click();
    await waitFrames(page, 18);
    await capturePng(page, 'm071_1440_eth.png');

    await page.locator('#tokens button', { hasText: /^SOL$/ }).first().click();
    await waitFrames(page, 18);
    await capturePng(page, 'm071_1440_sol.png');

    await page.locator('#tokens button', { hasText: /^USDT$/ }).first().click();
    await waitFrames(page, 18);
    await capturePng(page, 'm071_1440_usdt.png');

    await page.locator('#tokens button', { hasText: /^BNB$/ }).first().click();
    await waitFrames(page, 18);
    await capturePng(page, 'm071_1440_bnb.png');

    await page.locator('#tokens button', { hasText: /^USDC$/ }).first().click();
    await waitFrames(page, 18);
    await capturePng(page, 'm071_1440_usdc.png');

    report.desktopTokensMetrics = await page.evaluate(
      () => window.__PROWLX_SCENE_DIRECTOR__.renderingMetrics
    );

    // Gift Card Showroom on Home
    await page.evaluate(() => {
      document.getElementById('giftcards')?.scrollIntoView({ behavior: 'instant', block: 'center' });
    });
    await waitFrames(page, 20);
    await capturePng(page, 'm071_1440_giftcards.png');
    report.desktopGiftCardsMetrics = await page.evaluate(
      () => window.__PROWLX_SCENE_DIRECTOR__.renderingMetrics
    );

    await deskCtx.close();

    // 2. Mobile 390x844
    const mobCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    await attachPreserveDrawingBuffer(mobCtx);

    const mPage = await mobCtx.newPage();
    mPage.on('console', (m) => {
      if (m.type() === 'error') consoleErrors.push(`[mobile] ${m.text()}`);
    });
    mPage.on('pageerror', (e) => pageErrors.push(`[mobile] ${e.message}`));

    await mPage.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
    await mPage.waitForFunction(() => Boolean(window.__PROWLX_SCENE_DIRECTOR__?.renderingMetrics), {
      timeout: 25000,
    });
    await waitFrames(mPage, 18);
    await capturePng(mPage, 'm071_390_hero.png');
    report.mobileHero = await mPage.evaluate(() => {
      const r = document.querySelector('canvas')?.getBoundingClientRect();
      return {
        overflowX: document.documentElement.scrollWidth - window.innerWidth,
        canvasW: r ? Math.round(r.width) : 0,
        canvasH: r ? Math.round(r.height) : 0,
        metrics: window.__PROWLX_SCENE_DIRECTOR__.renderingMetrics,
      };
    });

    await mPage.locator('button[aria-label="Open navigation"]').tap();
    await mPage.waitForSelector('[role="dialog"][aria-label="Mobile navigation"]');
    await mPage.locator('[role="dialog"] a[href="/gift-cards"]').tap();
    await waitFrames(mPage, 22);
    await capturePng(mPage, 'm071_390_giftcards.png');
    report.mobileGiftCardsMetrics = await mPage.evaluate(
      () => window.__PROWLX_SCENE_DIRECTOR__.renderingMetrics
    );

    await mobCtx.close();

    report.consoleErrors = consoleErrors;
    report.consoleWarnings = consoleWarnings;
    report.pageErrors = pageErrors;
    report.httpErrors = httpErrors;
    console.log(JSON.stringify(report, null, 2));
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
