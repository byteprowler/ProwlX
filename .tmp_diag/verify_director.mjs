import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('/usr/local/share/bun-global/node_modules/playwright-core');

const BASE_URL = 'http://127.0.0.1:3000';
const EXEC_PATH = '/ms-playwright/chromium_headless_shell-1247/chrome-headless-shell-linux64/chrome-headless-shell';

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
    await page.waitForFunction(() => Boolean(window.__PROWLX_SCENE_DIRECTOR__), { timeout: 25000 });
    await waitFrames(page, 10);

    const sections = ['#universe', '#tokens', '#exchange', '#giftcards', '#markets', '#contact', '#site-footer'];
    const expected = ['hero', 'tokens', 'exchange', 'giftcards', 'markets', 'contact', 'footer'];

    const fwd = [];
    for (let i = 0; i < sections.length; i++) {
      if (i === 0) await page.evaluate(() => window.scrollTo(0, 0));
      else await page.evaluate((s) => document.querySelector(s)?.scrollIntoView({ behavior: 'instant', block: 'center' }), sections[i]);
      await waitFrames(page, 10);
      const t = await getTelemetry(page);
      fwd.push({ expected: expected[i], got: t?.activeScene, dir: t?.scrollDirection });
    }

    const rev = [];
    for (let i = sections.length - 1; i >= 0; i--) {
      if (i === 0) await page.evaluate(() => window.scrollTo(0, 0));
      else await page.evaluate((s) => document.querySelector(s)?.scrollIntoView({ behavior: 'instant', block: 'center' }), sections[i]);
      await waitFrames(page, 10);
      const t = await getTelemetry(page);
      rev.push({ expected: expected[i], got: t?.activeScene, dir: t?.scrollDirection });
    }

    results.forwardAllMatched = fwd.every((x) => x.expected === x.got);
    results.reverseAllMatched = rev.every((x) => x.expected === x.got);
    results.fwd = fwd;
    results.rev = rev;

    // Rapid Hero -> Footer -> Hero
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await waitFrames(page, 8);
    const bot = await getTelemetry(page);
    await page.evaluate(() => window.scrollTo(0, 0));
    await waitFrames(page, 10);
    const top = await getTelemetry(page);
    results.rapidHeroReset = top?.activeScene === 'hero' && top?.transitionProgress === 0;
    results.rapidBottom = bot?.activeScene;

    // Mid-page reload
    await page.evaluate(() => document.querySelector('#giftcards')?.scrollIntoView({ behavior: 'instant', block: 'center' }));
    await waitFrames(page, 8);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => Boolean(window.__PROWLX_SCENE_DIRECTOR__), { timeout: 25000 });
    await waitFrames(page, 12);
    const reloadTele = await getTelemetry(page);
    const reloadScroll = await page.evaluate(() => window.scrollY);
    results.midPageReload = { scrollY: reloadScroll, scene: reloadTele?.activeScene };

    results.consoleErrors = consoleErrors;
    results.pageErrors = pageErrors;
    console.log(JSON.stringify(results, null, 2));
    await deskCtx.close();
  } finally {
    await browser.close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
