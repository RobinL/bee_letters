import { pairedWings } from './foraging.js';
import { ATLAS, WINGS } from './insectArt.js';

// Offsets on the double-resolution paintings, measured from the thorax.
// The tip of the proboscis is the point that must meet the flower.
const profiles = {
    bee:       { pivot: [-2, -3], mouth: [36, 17], reach: 12, rate: 59, size: 0.43 },
    bumblebee: { pivot: [0, -8], mouth: [40, 18], reach: 13, rate: 51, size: 0.46 },
    hoverfly:  { pivot: [4, -6], mouth: [32, 12], reach: 10, rate: 76, size: 0.36 },
    hawkmoth:  { pivot: [6, -8], mouth: [38, 10], reach: 48, rate: 69, size: 0.46 },
    butterfly: { pivot: [0, 0], mouth: [0, -15], reach: 12, rate: 24, size: 0.42 },
    peacock:   { pivot: [0, 0], mouth: [0, -16], reach: 14, rate: 21, size: 0.44 },
    swallowtail: { pivot: [0, 0], mouth: [0, -16], reach: 15, rate: 18, size: 0.47 },
    marbledWhite: { pivot: [0, 0], mouth: [0, -16], reach: 11, rate: 27, size: 0.37 },
    elephantMoth: { pivot: [6, -8], mouth: [38, 9], reach: 45, rate: 62, size: 0.48 },
    gardenTiger: { pivot: [0, 0], mouth: [0, -16], reach: 7, rate: 35, size: 0.45 },
    silverY: { pivot: [0, 0], mouth: [0, -16], reach: 16, rate: 41, size: 0.38 },
    dragonfly: { pivot: [0, 0], rate: 48, size: 0.42 },
    ladybird:  { size: 0.36 }
};

export function createInsect(scene, kind, side, random) {
    const image = frame => scene.add.image(0, 0, ATLAS, frame);
    const body = image(kind);
    const group = scene.add.container(0, 0, [body]).setDepth(-1);
    const { pivot, mouth, reach, rate, size } = profiles[kind];
    const scale = size * (0.96 + random() * 0.12) * (side === 'top' ? 0.87 : 1);
    group.setScale(scale);
    if (kind === 'ladybird') {
        return { group, pose({ x, y }, air, time) {
            const step = Math.tanh(3 * Math.sin(time * 0.49));
            group.setPosition(x + 5 * step, y - step * 3);
            group.rotation = 0.65 + step * 0.4 + 0.12 * Math.sin(17 * time) * (1 - step * step);
        } };
    }

    const butterfly = pairedWings(kind);
    const moth = kind === 'silverY' || kind === 'gardenTiger';
    const hover = kind === 'hawkmoth' || kind === 'elephantMoth';
    const overhead = butterfly || kind === 'dragonfly';
    const wing = kind === 'butterfly' ? 'wing' + Math.floor(random() * WINGS.length) : kind + '-wing';
    const back = image(wing).setPosition(...pivot);
    const front = image(wing).setPosition(...pivot);
    group.addAt(back, 0);
    if (overhead) {
        back.setFlipX(true);
        group.addAt(front, 1);
    } else group.add(front);
    const tongue = mouth && image('tongue').setPosition(...mouth);
    if (tongue) group.addAt(tongue, 0);

    function pose(point, air, time, facing) {
        const wave = Math.sin(rate * time);
        const probe = Math.sin(time * 4.6 + 0.9 * Math.sin(time * 2.5));
        if (kind === 'dragonfly') {
            group.setPosition(point.x + 4 * Math.sin(time * 2.1), point.y - 21 + 3 * probe);
            group.rotation = 0.24 * Math.sin(time) + 1.32 * air * facing;
            front.rotation = (0.09 + 0.2 * air) * wave;
            back.rotation = -front.rotation;
            return;
        }
        if (butterfly) {
            // Deep powered strokes give way to glides, then slow basking.
            const beat = 0.60 + 0.4 * Math.sin(3.1 * time);
            // The nocturnal moths hold their wings like a tent while resting.
            const resting = moth ? 0.51 + 0.08 * probe : 0.72 + 0.27 * Math.cos(2.7 * time);
            const spread = 1 - beat * (0.46 + 0.39 * wave);
            back.scaleX = front.scaleX = resting + (spread - resting) * air;
            front.rotation = 0.09 * wave * air + (moth ? 0.45 * (1 - air) : 0);
            back.rotation = -front.rotation;
            group.rotation = 0.15 * probe + 1.21 * facing * air;
        } else {
            // The moth feeds on the wing. Flies brake and hover before
            // alighting, whereas the bees fold their wings on touchdown.
            const effort = hover ? 1 : air;
            back.rotation = -0.35 + effort * (1.04 + 0.48 * wave);
            front.rotation = -0.66 + effort * (0.88 + 0.74 * wave) + 0.04 * probe;
            front.scaleY = 1 - effort * 0.29 * (1 - Math.abs(wave));
            group.scaleX = facing * scale;
            group.rotation = facing * ((hover ? -0.11 : 0.27) - 0.34 * air + 0.085 * probe);
        }

        const length = reach * (1 - air) * (0.93 + 0.07 * probe);
        const angle = butterfly ? Math.PI - 0.28 * probe : -0.49 + 0.15 * probe;
        tongue.rotation = angle;
        tongue.scaleY = length / 48;
        const dx = (mouth[0] - length * Math.sin(angle)) * group.scaleX;
        const dy = (mouth[1] + length * Math.cos(angle)) * group.scaleY;
        const c = Math.cos(group.rotation), s = Math.sin(group.rotation);
        // Keep the tip at the nectar while the body nods and the wings beat.
        group.setPosition(point.x - dx * c + dy * s, point.y - dx * s - dy * c);
    }
    return { group, butterfly, pose };
}
