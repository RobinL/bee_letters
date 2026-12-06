import Phaser from 'phaser';

const bloomImages = import.meta.glob('./assets/images/flower/bloom/*.png', {
    eager: true,
    import: 'default'
});

export const BLOOM_TEXTURES = Object.entries(bloomImages).map(([path, url]) => ({
    key: path.split('/').at(-1).replace('.png', ''),
    url
}));

export const BLOOM_STYLES = [
    { name: 'daisy', innerCount: 7 },
    { name: 'sunflower', innerCount: 8 },
    { name: 'poppy', innerCount: 5 }
];

export function createBloom(scene, x, y, diameter, style) {
    const sprite = scene.add.image(x, y, `bloom-${style.name}-centre`).setDepth(-0.15);
    sprite.setScale(diameter * 0.52 / Math.max(sprite.width, sprite.height));

    return { sprite, x, y, diameter, style, bloom: null };
}

export function startBloom(scene, flower) {
    if (flower.bloom) {
        for (const petal of flower.bloom.petals) {
            scene.tweens.killTweensOf(petal);
            petal.destroy();
        }

        const styles = BLOOM_STYLES.filter(style => style !== flower.style);
        flower.style = Phaser.Utils.Array.GetRandom(styles);
        flower.sprite.setTexture(`bloom-${flower.style.name}-centre`);
        flower.sprite.setScale(flower.diameter * 0.52 / Math.max(flower.sprite.width, flower.sprite.height));
    }

    const startAngle = Phaser.Math.FloatBetween(0, Math.PI * 2);
    const count = flower.style.innerCount + Phaser.Math.Between(0, 1);
    const pending = createRing(count, startAngle, false);
    if (Phaser.Math.Between(0, 1)) {
        pending.push(...createRing(count, startAngle + Math.PI / count, true));
    }

    const bloom = { petals: [], pending, elapsed: 0, nextPetalAt: 0, interval: 1650 / pending.length };
    flower.bloom = bloom;
    return bloom;
}

function createRing(count, startAngle, outer) {
    return Array.from({ length: count }, (_, index) => ({
        angle: startAngle + 2 * Math.PI * index / count + Phaser.Math.FloatBetween(-0.06, 0.06),
        outer
    }));
}

export function paintBloomPetals(scene, flower, bloom, x, y, delta) {
    if (flower.bloom !== bloom || !bloom.pending.length) return;

    bloom.elapsed += delta;
    const flightAngle = Math.atan2(y - flower.y, x - flower.x);
    while (bloom.pending.length && bloom.elapsed >= bloom.nextPetalAt) {
        // Fill the open slot closest to the picture's current direction.
        let nearest = 0;
        let closestDistance = Infinity;
        for (const [index, slot] of bloom.pending.entries()) {
            const distance = Math.abs(Phaser.Math.Angle.Wrap(slot.angle - flightAngle));
            if (distance < closestDistance) {
                closestDistance = distance;
                nearest = index;
            }
        }

        const [slot] = bloom.pending.splice(nearest, 1);
        bloom.petals.push(revealPetal(scene, flower, slot));
        bloom.nextPetalAt += bloom.interval;
    }
}

function revealPetal(scene, flower, { angle, outer }) {
    const variant = Phaser.Math.Between(1, 3);
    const radius = flower.diameter * (outer ? 0.18 : 0.135) + Phaser.Math.FloatBetween(-2, 2);
    const x = flower.x + Math.cos(angle) * radius;
    const y = flower.y + Math.sin(angle) * radius;
    const petal = scene.add.image(x, y, `bloom-${flower.style.name}-petal-${variant}`)
        .setOrigin(0.5, 0.96)
        .setRotation(angle + Math.PI / 2)
        .setDepth(outer ? -0.6 : -0.35);
    const length = flower.diameter * (outer ? 0.38 : 0.35) * Phaser.Math.FloatBetween(0.94, 1.06);
    const scale = length / petal.height;
    petal.setScale(scale * 0.55).setAlpha(0);
    scene.tweens.add({
        targets: petal,
        scale,
        alpha: 1,
        duration: 300,
        ease: 'Sine.easeOut'
    });
    return petal;
}
