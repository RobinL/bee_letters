import { MUSIC_DEFAULT_VOLUME } from './config.js';

const ivy = 0x215a45;
const holdTime = 600;

// The same small clearing above the right branch holds all the controls.
// While playing, a short press or brushing it with a finger never exits.
export function createRoundControls(scene, music) {
    const x = scene.scale.width - 330;
    const y = 39;
    const layer = scene.add.container(x, y).setDepth(205);
    const graphics = () => {
        const ink = scene.add.graphics();
        layer.add(ink);
        return ink;
    };
    function label(left, copy) {
        const text = scene.add.text(left, 0, copy, {
            fontSize: '21px', fontFamily: 'Andika, sans-serif', color: '#214c39'
        }).setOrigin(0.5);
        layer.add(text);
        return text;
    }
    function zone(left, width) {
        const area = scene.add.zone(left, 0, width, 73).setInteractive({ useHandCursor: true });
        layer.add(area);
        return area;
    }
    const page = graphics();
    page.fillStyle(0x193722, 0.22).fillRoundedRect(0, -23, 315, 54, 25);
    page.fillStyle(0xfffae9, 0.97).fillRoundedRect(0, -27, 315, 54, 25);
    page.lineStyle(2.5, 0xae975f).strokeRoundedRect(0, -27, 315, 54, 25);
    page.lineStyle(1.5, 0xc8b68a).lineBetween(166, -17, 166, 17);
    const note = graphics();
    const toggle = zone(26, 55);
    const track = graphics();
    const volume = zone(110, 110);
    let adjusting;
    const left = 65, span = 83;
    function setLevel(level) {
        if (music) {
            scene.registry.set('musicVolume', level);
            if (level) scene.registry.set('lastAudible', level);
            music.setVolume(level);
        }
        note.clear().fillStyle(ivy).fillEllipse(23, 7, 15, 11);
        note.lineStyle(4, ivy).beginPath().moveTo(28, 7).lineTo(28, -13).lineTo(40, -16).strokePath();
        if (!level) note.lineStyle(4, 0xba5438).lineBetween(14, -14, 42, 14);
        track.clear().fillStyle(0xdccfa6).fillRoundedRect(left, -4, span, 8, 4);
        const filled = level * span;
        if (filled) track.fillStyle(ivy).fillRoundedRect(left, -4, filled, 8, Math.min(4, filled / 2));
        track.fillStyle(0xfdda77).fillCircle(left + filled, 0, 11);
        track.lineStyle(2.5, 0x866222).strokeCircle(left + filled, 0, 11);
    }
    if (music) {
        setLevel(scene.registry.get('musicVolume') ?? MUSIC_DEFAULT_VOLUME);
        toggle.on('pointerdown', () => setLevel(music.volume ? 0 : scene.registry.get('lastAudible') || MUSIC_DEFAULT_VOLUME));
    } else {
        setLevel(0);
        track.setAlpha(0.45);
        note.setAlpha(0.6);
        toggle.disableInteractive();
        volume.disableInteractive();
    }
    const adjust = p => setLevel(Math.min(1, Math.max(0, (p.x - x - left) / span)));
    volume.on('pointerdown', p => {
        adjusting = p;
        adjust(p);
    });
    scene.input.on('pointermove', p => {
        if (p === adjusting && p.isDown) adjust(p);
    });

    const arrow = graphics();
    arrow.lineStyle(3, ivy).beginPath().moveTo(197, -9).lineTo(188, 0).lineTo(197, 9).strokePath();
    arrow.lineBetween(188, 0, 206, 0);
    const back = label(250, 'Hold to exit').setFontSize(19);
    arrow.setX(-10);
    const button = zone(242, 145);
    const meter = graphics();
    let holding, timer, leaving = false;

    function cancel() {
        timer?.remove(false);
        timer = null;
        holding = null;
        meter.clear();
    }
    function exit() {
        if (leaving) return;
        leaving = true;
        cancel();
        scene.scene.start('Menu');
    }
    button.on('pointerdown', p => {
        if (scene.gameComplete) return exit();
        if (holding) return;
        holding = p;
        timer = scene.time.delayedCall(holdTime, () => {
            if (holding?.isDown) exit();
            else cancel();
        });
    });
    function release(p) {
        if (holding === p) cancel();
        if (adjusting === p) adjusting = null;
    }
    button.on('pointerout', release);
    scene.input.on('pointerup', release);
    scene.input.on('pointerupoutside', release);
    const blur = () => {
        adjusting = null;
        cancel();
    };
    // A touch can leave the canvas without leaving the Phaser zone first.
    scene.input.on('gameout', blur);
    window.addEventListener('blur', blur);
    function update() {
        if (!timer) return;
        const progress = timer.getProgress();
        meter.clear().lineStyle(5, 0xd38b24).lineBetween(188, 18, 188 + progress * 108, 18);
    }

    function finish() {
        blur();
        back.setText('Back').setFontSize(23).setX(256);
        arrow.setX(3);
        volume.disableInteractive();
        track.setVisible(false);
        const replay = graphics();
        replay.lineStyle(1.5, 0xc8b68a).lineBetween(53, -17, 53, 17);
        replay.lineStyle(3, ivy).beginPath().arc(76, 0, 10, -Math.PI * 0.6, Math.PI * 0.92).strokePath();
        replay.fillStyle(ivy).fillTriangle(61, -6, 73, -6, 67, 5);
        label(120, 'Again');
        zone(110, 108).on('pointerdown', () => {
            if (!leaving) scene.scene.start('Preloader');
            leaving = true;
        });
    }
    function destroy() {
        window.removeEventListener('blur', blur);
    }
    return { update, finish, destroy };
}
