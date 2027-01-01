// Exercise the built pages with the same visible prompts a player sees.
import assert from 'node:assert/strict';
import { chromium, devices } from 'playwright';
import { preview } from 'vite';

function solve(text) {
    const [a, b] = text.match(/\d+/g).map(Number);
    if (text.includes(' + ')) return a + b;
    if (text.includes(' − ')) return a - b;
    if (text.startsWith('Double')) return 2 * a;
    if (text.startsWith('half')) return a / 2;
    if (text.startsWith('Share')) return a / b;
    throw new Error(text);
}

const server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false } });
let browser;
try {
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--disable-gpu', '--disable-webgl'] });
    const url = server.resolvedUrls.local[0];
    for (const mobile of [true, false]) {
        const page = await browser.newPage({
            ...(mobile ? devices['iPhone 13'] : { viewport: { width: 1100, height: 700 } }),
            deviceScaleFactor: 1, reducedMotion: mobile ? 'reduce' : 'no-preference', serviceWorkers: 'block'
        });
        const errors = [];
        page.on('pageerror', e => { console.error(e); errors.push(e.message); });
        await page.route('https://www.googletagmanager.com/**', route => route.fulfill({ body: '' }));
        await page.goto(url);
        await page.waitForSelector('#sounds button');
        await page.goto(url + 'maths/');
        await page.waitForSelector('#year option', { state: 'attached' });
        assert.equal(await page.locator('#year option').count(), 7);
        async function onLawn() {
            await page.waitForFunction(() => {
                const card = document.querySelector('.equation').getBoundingClientRect();
                const art = document.querySelector('#board > canvas').getBoundingClientRect();
                return card.top >= art.top && card.bottom <= art.bottom &&
                    card.left >= art.left && card.right <= art.right &&
                    Math.abs(card.y + card.height / 2 - art.y - art.height / 2) < 3;
            });
        }
        const prompt = page.locator('#question');
        const answer = page.locator('#answer');
        const press = async key => page.getByRole('button', { name: key, exact: true }).tap();
        const enter = async value => {
            if (mobile) {
                for (const digit of String(value)) await press(digit);
                await press('Check answer');
            } else {
                await page.keyboard.type(String(value));
                await page.keyboard.press('Enter');
            }
        };
        for (const place of mobile ? ['garden', 'reef', 'patch', 'jungle'] : ['garden']) {
            await page.click('[data-map=' + place + ']');
            await page.click('#start');
            await answer.waitFor();
            assert.equal(await page.locator('#keypad').isVisible(), mobile);
            await onLawn();
            await enter(99);
            assert.equal(await page.textContent('#feedback'), 'Try again');
            assert.equal(await page.textContent('#count'), '0 / 9');
            for (let i = 1; i <= 9; i++) {
                await page.waitForFunction(() => !document.querySelector('#answer').readOnly);
                await enter(solve(await prompt.textContent()));
                assert.equal(await page.textContent('#count'), i + ' / 9');
                if (i === 2 && mobile) {
                    await page.waitForFunction(() => !document.querySelector('#answer').readOnly);
                    const pending = await prompt.textContent();
                    await page.reload();
                    await page.click('#start');
                    await answer.waitFor();
                    assert.equal(await prompt.textContent(), pending);
                    assert.equal(await page.textContent('#count'), '2 / 9');
                    await page.click('#look');
                    assert.equal(await answer.isVisible(), false);
                    await page.click('#look');
                    await answer.waitFor();
                    await page.setViewportSize({ width: 844, height: 390 });
                    await onLawn();
                }
            }
            await page.waitForSelector('#picture');
            await page.click('#picture');
            await page.waitForSelector('#postcard img');
            await page.click('#postcard button');
            await page.click('#again');
            await answer.waitFor();
            assert.equal(await page.textContent('#count'), '0 / 9');
            await page.click('#back');
            await page.waitForSelector('#menu');
            if (mobile) await page.setViewportSize({ width: 390, height: 844 });
            assert.deepEqual(errors, []);
            console.log(place, mobile ? 'touch' : 'keyboard', 'passed');
        }
        await page.close();
    }
} finally {
    await browser?.close();
    await server.close();
}
