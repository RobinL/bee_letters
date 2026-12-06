import Phaser from 'phaser';

const bloomImages = import.meta.glob('./assets/images/flower/bloom/*.png', {
    eager: true,
    import: 'default'
});

export const BLOOM_TEXTURES = Object.entries(bloomImages).map(([path, url]) => ({
    key: path.split('/').at(-1).replace('.png', ''),
    url
}));

// Ring sizes reflect the width of each painted petal. Shorter inner rings fill out layered flowers.
export const BLOOM_STYLES = [
    { name: 'daisy', centre: 0.41, rings: [12] },
    { name: 'sunflower', centre: 0.46, rings: [13, 12] },
    { name: 'poppy', centre: 0.36, rings: [6] },
    { name: 'cosmos', centre: 0.34, rings: [7], inset: 0.045 },
    { name: 'marigold', centre: 0.38, rings: [8, 7], inset: 0.04 },
    { name: 'cornflower', centre: 0.34, rings: [8, 9], inset: 0.065 },
    { name: 'anemone', centre: 0.37, rings: [6] },
    { name: 'dahlia', centre: 0.32, rings: [11, 9] },
    { name: 'zinnia', centre: 0.39, rings: [9, 8] }
];

const FULL_TURN = Math.PI * 2;
const PETAL_TRANSITION_MS = 320;

export function createBloom(scene, x, y, diameter, style) {
    const sprite = scene.add.image(x, y, `bloom-${style.name}-centre`).setDepth(-0.15);
    const flower = { sprite, x, y, diameter, radius: diameter / 2, style, petals: [], bloom: null };
    setCentre(flower, style);
    for (const slot of arrangePetals(style)) {
        addPetal(scene, flower, slot, false);
    }
    return flower;
}

function setCentre(flower, style) {
    flower.sprite.setTexture(`bloom-${style.name}-centre`);
    flower.sprite.setScale(flower.diameter * style.centre / Math.max(flower.sprite.width, flower.sprite.height));
}

export function startBloom(flower, startAngle) {
    const styles = BLOOM_STYLES.filter(style => style !== flower.style && style !== flower.bloom?.style);
    const style = Phaser.Utils.Array.GetRandom(styles);
    const upcoming = arrangePetals(style).map(slot => ({
        ...slot,
        afterAngle: Phaser.Math.Wrap(slot.angle - startAngle, 0, FULL_TURN),
        outgoing: []
    })).sort((first, second) => first.afterAngle - second.afterAngle);

    // Pair each visible old petal with the closest incoming one, including when answers arrive mid-swap.
    for (const petal of flower.petals) {
        let closest = upcoming[0];
        let distance = Infinity;
        for (const slot of upcoming) {
            const gap = Math.abs(Phaser.Math.Angle.Wrap(petal.angle - slot.angle));
            if (gap < distance) {
                distance = gap;
                closest = slot;
            }
        }
        closest.outgoing.push(petal);
    }

    const bloom = { style, upcoming };
    flower.bloom = bloom;
    return bloom;
}

function arrangePetals(style) {
    const rotation = Phaser.Math.FloatBetween(0, FULL_TURN);
    const dominant = Phaser.Math.Between(1, 3);
    return style.rings.flatMap((count, ring) => Array.from({ length: count }, (_, index) => ({
        angle: rotation + FULL_TURN * (index + ring * 0.5) / count + Phaser.Math.FloatBetween(-0.04, 0.04),
        ring,
        texture: `bloom-${style.name}-petal-${Math.random() < 0.65 ? dominant : Phaser.Math.Between(1, 3)}`
    })));
}

export function paintBloomPetals(scene, flower, bloom, travelledAngle) {
    if (flower.bloom !== bloom) return;

    while (bloom.upcoming.length && bloom.upcoming[0].afterAngle <= travelledAngle) {
        const slot = bloom.upcoming.shift();
        if (flower.style !== bloom.style) {
            flower.style = bloom.style;
            setCentre(flower, flower.style);
        }
        for (const petal of slot.outgoing) {
            flower.petals.splice(flower.petals.indexOf(petal), 1);
            scene.tweens.killTweensOf(petal.sprite);
            scene.tweens.add({
                targets: petal.sprite,
                scale: petal.sprite.scaleX * 0.55,
                alpha: 0,
                duration: PETAL_TRANSITION_MS,
                ease: 'Sine.easeIn',
                onComplete: () => petal.sprite.destroy()
            });
        }
        addPetal(scene, flower, slot, true);
    }
}

function addPetal(scene, flower, { angle, ring, texture }, animate) {
    const inset = flower.style.inset ?? 0;
    const root = flower.diameter * ((ring ? 0.1 : 0.115) - inset);
    const x = flower.x + Math.cos(angle) * root;
    const y = flower.y + Math.sin(angle) * root;
    const sprite = scene.add.image(x, y, texture)
        .setOrigin(0.5, 1)
        .setRotation(angle + Math.PI / 2)
        .setDepth(ring ? -0.35 : -0.6);
    const length = flower.diameter * ((ring ? 0.27 : 0.39) + inset) * Phaser.Math.FloatBetween(0.95, 1.05);
    // Fit the rotated petal, including its width, inside the space reserved for the bloom.
    const aspect = sprite.width / sprite.height;
    const diagonal = Math.hypot(1, aspect / 2);
    const scale = Math.min(length, (flower.radius - root) / diagonal) / sprite.height;
    flower.petals.push({ sprite, angle });

    if (!animate) {
        sprite.setScale(scale);
        return;
    }
    sprite.setScale(scale * 0.55).setAlpha(0);
    scene.tweens.add({
        targets: sprite,
        scale,
        alpha: 1,
        duration: PETAL_TRANSITION_MS,
        ease: 'Sine.easeOut'
    });
}
