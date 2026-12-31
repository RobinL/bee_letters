// Run after npm run build or npm run build:next. Use an installed Playwright browser or
// provide CHROMIUM_PATH. No test hooks are needed in the shipped game.
import assert from 'node:assert/strict';
import { chromium, devices } from 'playwright';
import { preview } from 'vite';
import { pictureTray } from '../src/roundMemory.js';
import { playLayout } from '../src/playLayout.js';
import { closeView } from '../src/garden/explore.js';
import { packetLayout } from '../src/patch/packets.js';
import { rabbitSide } from '../src/patch/harvest.js';

const round = {
    letters: ['s', 'a', 't'], seed: 2028684706, ending: 'orchard',
    opening: ['poppy', 'sunflower', 'anemone'], matches: []
};
const tray = pictureTray(round);
function nextMatch() {
    const { slot, key, targets } = tray.slots.values().next().value;
    round.matches.push({ slot, key, letter: targets[0], style: 'daisy' });
    tray.deal(slot);
}
while (tray.slots.size > 2) nextMatch();

async function resume(page, state) {
    if (state) await page.evaluate(saved => {
        sessionStorage.setItem('bee-letters/round-v1:' + location.pathname, JSON.stringify(saved));
    }, state);
    await page.reload();
    await page.locator('#start.resume').tap();
    await page.waitForSelector('#play-bar:not([hidden])');
    await page.waitForSelector('#loading-status', { state: 'hidden' });
    const layout = playLayout(await page.locator('#board').boundingBox());
    const canvas = await page.locator('#board > canvas').boundingBox();
    const tap = ({ x, y }) => page.touchscreen.tap(
        canvas.x + (x - layout.left) / layout.width * canvas.width,
        canvas.y + y / layout.height * canvas.height);
    return { layout, canvas, tap };
}

async function lastPicture(page, map, seed) {
    const saved = { ...round, map, quick: true, seed, matches: [] };
    const tray = pictureTray(saved);
    while (tray.slots.size > 1) {
        const { slot, key, targets } = tray.slots.values().next().value;
        saved.matches.push({ slot, key, letter: targets[0], style: 'daisy' });
        tray.deal(slot);
    }
    const last = tray.slots.values().next().value;
    return { saved, last, ...await resume(page, saved) };
}

async function checkReef(page) {
    const { saved, last, canvas, layout, tap } = await lastPicture(page, 'reef', 14);
    const phone = page.viewportSize();
    const score = page.locator('#count');
    const look = page.locator('#look');
    const card = page.locator('.reef-guide');
    const ready = () => page.waitForSelector('#look[aria-pressed="false"]');
    const zoomed = () => page.waitForSelector('#look[aria-pressed="true"]');

    // Start a pinch on a selected shell. Its release must not consume
    // the final picture, even after turning the phone sideways.
    const letter = layout.flower(saved.letters.indexOf(last.targets[0]));
    await tap(layout.picture(last.slot));
    const session = await page.context().newCDPSession(page);
    const x = canvas.x + (letter.x - layout.left) * canvas.width / layout.width;
    const y = canvas.y + letter.y * canvas.height / layout.height;
    const side = x < phone.width / 2 ? 1 : -1;
    const touch = (type, points) => session.send('Input.dispatchTouchEvent', {
        type, touchPoints: points.map((dx, id) => ({ x: x + dx * side, y, id }))
    });
    await touch('touchStart', [0]);
    await touch('touchStart', [0, 58]);
    await touch('touchMove', [-25, 105]);
    await touch('touchEnd', []);
    await session.detach();
    await zoomed();
    await page.setViewportSize({ width: phone.height, height: phone.width });
    await page.waitForFunction(() => document.querySelector('#board > canvas').width >
        document.querySelector('#board > canvas').height);
    await page.locator('#closer').tap();
    await page.locator('#wider').tap();
    await zoomed();
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('Escape');
    await ready();
    assert.equal(await score.textContent(), '8 / 9');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'board');
    await page.setViewportSize(phone);
    await page.waitForFunction(() => document.querySelector('#board > canvas').width <
        document.querySelector('#board > canvas').height);
    await tap(layout.picture(last.slot));
    await tap(letter);
    await page.waitForSelector('#picture:visible');
    assert.equal(await score.textContent(), '9 / 9');
    await card.waitFor();
    assert.equal(await card.locator('strong').textContent(), 'octopus');
    await card.getByRole('button', { name: 'Next discovery' }).tap();
    assert.notEqual(await card.locator('strong').textContent(), 'octopus');
    await card.locator('.animal').tap();
    await zoomed();
    assert.equal(await card.isHidden(), true);
    await look.tap();
    await ready();

    // The still guest is easy to find in the centre of the channel.
    await tap({ x: layout.left + 742, y: 380 });
    await card.waitFor();
    assert.equal(await card.locator('strong').textContent(), 'octopus');
    await card.getByRole('button', { name: 'Close card' }).tap();
    await page.keyboard.press('g');
    await card.waitFor();
    await page.keyboard.press('ArrowRight');
    assert.notEqual(await card.locator('strong').textContent(), 'octopus');
    await page.keyboard.press('Escape');
    assert.equal(await card.isHidden(), true);

    // In this still painting the open water is west of the octopus.
    // A blue-green chromis swims to the right edge of the food. Inspecting
    // and dismissing the card must leave that same fish within reach.
    await tap({ x: layout.left + 440, y: 320 });
    assert.equal(await card.isHidden(), true);
    for (let i = 0; i < 2; i++) {
        await tap({ x: layout.left + 475, y: 289 });
        await card.waitFor();
        assert.equal(await card.locator('strong').textContent(), 'chromis');
        await card.getByRole('button', { name: 'Close card' }).tap();
    }
    const moon = page.locator('#reef-moon');
    await moon.tap();
    await card.waitFor();
    assert.equal(await card.locator('strong').textContent(), 'flashlight fish');
    await card.locator('.animal').tap();
    await zoomed();
    await look.tap();
    await ready();
    await page.keyboard.press('n');
    await card.waitFor();
    assert.equal(await card.locator('strong').textContent(), 'octopus');
    await moon.tap();
    await page.locator('#again').tap();
    await page.waitForFunction(() => document.querySelector('#count').textContent === '0 / 9');
    assert.equal(await moon.count(), 1);
    assert.equal(await moon.isHidden(), true);
    assert.equal(await card.count(), 1);
    assert.equal(await card.isHidden(), true);
    await page.locator('#back').tap();
    await page.waitForSelector('#menu:visible');
}

async function checkPatch(page) {
    const { saved, last, layout, canvas, tap } = await lastPicture(page, 'patch', 3);
    await tap(layout.picture(last.slot));
    await tap(layout.flower(saved.letters.indexOf(last.targets[0])));
    await page.waitForSelector('#picture:visible');
    assert.equal(await page.locator('#count').textContent(), '9 / 9');

    // A fast finger can travel across a whole row between move events.
    // Use the same touch sequence for winding the magnifying glass forward.
    const session = await page.context().newCDPSession(page);
    async function swipe(start, end, y) {
        const send = (type, x) => session.send('Input.dispatchTouchEvent', {
            type, touchPoints: x === undefined ? [] : [{
                x: canvas.x + x * canvas.width / layout.width,
                y: canvas.y + y * canvas.height / layout.height
            }]
        });
        await send('touchStart', start);
        await send('touchMove', end);
        await send('touchEnd');
    }
    const roots = () => page.screenshot({ clip: {
        x: canvas.x + canvas.width * 0.25, y: canvas.y + canvas.height * 675 / layout.height,
        width: canvas.width * 0.5, height: canvas.height * 87 / layout.height
    } });
    const before = await roots();
    await swipe(218, 1126, 701);
    const after = await roots();
    assert.ok(!before.equals(after), 'a swipe lifts the vegetables it crosses');
    await swipe(1126, 218, 701);
    assert.ok(after.equals(await roots()), 'the same row cannot be picked twice');

    // Gather the rest, then ask the basket for a packet while looking
    // closely. The phone should return to the tray to show the harvest.
    const basket = { x: layout.left + 672, y: 408 };
    await tap(basket);
    await page.waitForFunction(() => document.querySelector('#tip').textContent.includes('what grew'));
    await page.locator('#look').tap();
    const view = closeView(canvas.width / canvas.height, 672, 408);
    await page.touchscreen.tap(
        canvas.x + canvas.width * (0.5 + (672 - view.x) / view.width),
        canvas.y + canvas.height * (0.5 + (408 - view.y) / view.height));
    await page.waitForSelector('#look[aria-pressed="false"]');

    // With motion reduced only the packets in this part of the tray
    // change on tap. Compare the two actual paintings, without a fixture.
    const { cards } = packetLayout(layout, 1);
    assert.equal(cards.length, 3);
    const centre = cards[0];
    const packet = () => page.screenshot({ clip: {
        x: canvas.x + canvas.width * 0.42,
        y: canvas.y + canvas.height * (centre.y - 82) / layout.height,
        width: canvas.width * 0.16, height: canvas.height * 164 / layout.height
    } });
    const first = await packet();
    await tap({ x: layout.left + centre.x, y: centre.y });
    assert.ok(!first.equals(await packet()), 'tapping the packet shows another crop');

    // Reduced motion advances the magnified plant one stage per tap.
    // The glass is opposite the packet when there is room for only one.
    const side = rabbitSide(saved.seed);
    const x = 672 - side * 348;
    const glass = () => page.screenshot({ clip: {
        x: canvas.x + canvas.width * (x - 90) / layout.width,
        y: canvas.y + canvas.height * 303 / layout.height,
        width: canvas.width * 180 / layout.width, height: canvas.height * 180 / layout.height
    } });
    const ripe = await glass();
    await tap({ x: layout.left + x, y: 393 });
    assert.ok(!ripe.equals(await glass()), 'tapping the glass shows the young plant');
    await swipe(x - 108, x + 108, 393);
    assert.ok(ripe.equals(await glass()), 'sliding right restores the same mature plant');
    await session.detach();
    await tap({ x: layout.left + 762, y: 266 });
    await page.waitForFunction(() => document.querySelector('#tip').textContent.includes('Tap fruit'));
    assert.equal(await page.locator('#count').textContent(), '9 / 9');
    await tap(basket);
    await page.waitForFunction(() => document.querySelector('#tip').textContent.includes('what grew'));
    await page.locator('#back').tap();
    await page.waitForSelector('#menu:visible');
}

async function check(page, url) {
    const errors = [];
    page.on('pageerror', error => errors.push(error));
    await page.route('https://www.googletagmanager.com/**', route => route.abort());
    await page.goto(url);
    await page.waitForSelector('#sounds button');
    assert.equal(await page.locator('#places [aria-pressed="true"]').getAttribute('data-map'), 'garden');
    assert.equal(await page.locator('#places button').count(), 4);
    await page.selectOption('#length', 'quick');
    for (const letter of round.letters) {
        await page.locator('#sounds button').getByText(letter, { exact: true }).tap();
    }
    const packs = [];
    page.on('request', request => {
        if (request.url().endsWith('.pack')) packs.push(request.url().split('/').pop());
    });
    for (const map of ['garden', 'reef', 'patch', 'jungle']) {
        await page.locator('[data-map=' + map + ']').tap();
        await page.locator('#start').tap();
        await page.waitForSelector('#play-bar:visible');
        await page.waitForSelector('#loading-status', { state: 'hidden' });
        assert.equal(await page.locator('#count').innerText(), '0 / 9');
        if (map !== 'garden') assert.ok(packs.some(file => file.startsWith(map + '-')));
        if (map === 'jungle') assert.ok(packs.every(file => !/^(creek|canopy)-/.test(file)));
        await page.locator('#back').tap();
        await page.waitForSelector('#menu:visible');
    }
    await page.locator('#clear').tap();
    assert.equal(await page.locator('#start').isDisabled(), true);
    await checkReef(page);
    await checkPatch(page);

    async function match(state) {
        const { layout, tap } = await resume(page, state);
        const item = tray.slots.values().next().value;
        await tap(layout.portrait ? layout.picture(item.slot) : item.lawn);
        await tap(layout.flower(round.letters.indexOf(item.targets[0])));
        nextMatch();
        await page.waitForFunction(score => document.querySelector('#count').textContent === score,
            round.matches.length + ' / ' + tray.total);
    }

    await match(round);
    await page.setViewportSize({ width: 667, height: 320 });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await match();
    await page.waitForSelector('#picture:visible');
    assert.match(await page.locator('#tip:visible').innerText(), /fruit/);
    await page.locator('#picture').tap();
    await page.waitForFunction(() => document.querySelector('#postcard img').naturalWidth === 1440);
    await page.locator('#postcard button').tap();
    await page.locator('#again').tap();
    await page.waitForFunction(() => document.querySelector('#count').textContent.startsWith('0 /'));
    await page.locator('#back').tap();
    await page.locator('#start:not(.resume)').waitFor();
    await page.locator('.tour-link').tap();
    await page.waitForSelector('#stage[data-state=growing]');
    await page.locator('#toggle').tap();
    await page.setViewportSize({ width: 320, height: 568 });
    await page.waitForFunction(() => {
        const stage = document.querySelector('#stage').getBoundingClientRect();
        const canvas = document.querySelector('#stage canvas');
        return stage.width <= 320 && Math.abs(canvas.getBoundingClientRect().width - stage.width) < 2 &&
            canvas.getContext('2d').getImageData(10, 10, 1, 1).data[3];
    });
    // While paused, zoom must still redraw and leave the chapter intact.
    await page.locator('#look').tap();
    await page.locator('#closer').tap();
    await page.waitForFunction(() => {
        const canvas = document.querySelector('#stage canvas');
        return canvas.height > canvas.width && canvas.getContext('2d').getImageData(30, 30, 1, 1).data[3];
    });
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => {
        const canvas = document.querySelector('#stage canvas');
        return canvas.width > canvas.height && canvas.getContext('2d').getImageData(30, 30, 1, 1).data[3];
    });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const pond = page.locator('button[data-chapter=pond]');
    await pond.tap();
    await page.waitForSelector('#stage[data-state=grown][data-chapter=pond]');
    const other = await page.locator('option:not(:checked)').first().getAttribute('value');
    await page.selectOption('#place', other);
    await page.waitForSelector(`#stage[data-state=grown][data-place="${other}"][data-chapter=pond]`);
    const stage = page.locator('#stage');
    const first = await stage.getAttribute('data-variant');
    const seed = new URL(page.url()).searchParams.get('seed');
    await page.locator('#isolate').check();
    await pond.tap();
    const second = await stage.getAttribute('data-variant');
    assert.ok(first && second && first !== second);
    assert.equal(await page.locator('#isolate').isChecked(), true);
    assert.equal(new URL(page.url()).searchParams.get('seed'), seed);
    assert.equal(new URL(page.url()).searchParams.get('variant'), second);
    await page.reload();
    await page.waitForSelector('#stage[data-state=grown]');
    assert.equal(await stage.getAttribute('data-variant'), second);
    assert.equal(await stage.getAttribute('data-place'), other);
    assert.deepEqual(errors, []);
}

const server = await preview({ base: '/bee_letters/', preview: { host: '127.0.0.1', port: 0, open: false } });
let browser;
try {
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
    const page = await browser.newPage({
        ...devices['iPhone 13'], reducedMotion: 'reduce', serviceWorkers: 'block'
    });
    page.setDefaultTimeout(45000);
    await check(page, server.resolvedUrls.local[0]);
    console.log('Phone checks passed for four places, pinch zoom, reef field guide, swipe harvest, packets, magnifier, replanting, touch, reload, rotation, postcard, replay, pause and garden variants.');
} finally {
    await browser?.close();
    await server.close();
}
