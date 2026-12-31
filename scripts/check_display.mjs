// Run against the production build. Simulate display geometry and the
// hints used to choose a rendering budget. This is not a GPU benchmark.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';

const server = await preview({ base: '/bee_letters/', preview: { host: '127.0.0.1', port: 0, open: false } });
let browser;
try {
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
    const viewport = { width: 1512, height: 935 };
    const page = await browser.newPage({ viewport, deviceScaleFactor: 2, reducedMotion: 'reduce', serviceWorkers: 'block' });
    const errors = [];
    page.on('pageerror', error => errors.push(error));
    await page.addInitScript(() => {
        Object.defineProperty(navigator, 'hardwareConcurrency', { value: 8 });
        Object.defineProperty(navigator, 'deviceMemory', { value: undefined });
    });
    await page.goto(server.resolvedUrls.local[0] + 'play.html?play=reef', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#play-bar:visible');
    await page.waitForSelector('#loading-status', { state: 'hidden' });

    assert.equal(page.url(), server.resolvedUrls.local[0]);
    const canvas = page.locator('#board > canvas');
    async function nativeSize() {
        await page.waitForFunction(() => {
            const board = document.querySelector('#board > canvas');
            const rect = board.getBoundingClientRect();
            return Math.abs(board.width - 2 * rect.width) <= 3 && Math.abs(board.height - 2 * rect.height) <= 3;
        });
        return canvas.evaluate(c => [c.width, c.height]);
    }

    const start = await nativeSize();
    assert.equal(start[0], viewport.width * 2);
    await canvas.hover();
    await page.mouse.wheel(0, -124);
    await page.waitForSelector('#look[aria-pressed="true"]');
    const close = await nativeSize();
    assert.ok(close[1] > start[1]);
    await page.setViewportSize({ width: 1300, height: 800 });
    await page.waitForFunction(() => document.querySelector('#board > canvas').width === 2600);
    await nativeSize();
    await page.keyboard.press('Escape');
    await page.waitForSelector('#look[aria-pressed="false"]');
    await page.setViewportSize(viewport);
    await page.waitForFunction(() => document.querySelector('#board > canvas').width === 3024);

    // Move the same logical window to a 1× screen and back. CDP may
    // update devicePixelRatio silently without firing a media query.
    const session = await page.context().newCDPSession(page);
    const move = deviceScaleFactor => session.send('Emulation.setDeviceMetricsOverride',
        { ...viewport, deviceScaleFactor, mobile: false });
    await move(1);
    await page.waitForFunction(() => document.querySelector('#board > canvas').width === 1792);
    await move(2);
    assert.deepEqual(await nativeSize(), start);
    await session.detach();
    assert.equal(await page.locator('#count').textContent(), '0 / 9');
    assert.deepEqual(errors, []);
    console.log('Display checks passed. Board', start.join(' × '), 'and close view', close.join(' × '));
} finally {
    await browser?.close();
    await server.close();
}
