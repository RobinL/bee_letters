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
    const sprite = scene.add.image(x, y, `bloom-${style.name}-centre`);
    sprite.setScale(diameter * 0.52 / Math.max(sprite.width, sprite.height)).setDepth(-0.15);

    return {
        sprite,
        x,
        y,
        diameter,
        style,
        direction: Phaser.Math.FloatBetween(0, Math.PI * 2),
        innerCount: style.innerCount + Phaser.Math.Between(0, 1),
        innerPetals: [],
        outerPetals: []
    };
}

export function addBloomPetal(scene, bloom) {
    const outer = bloom.innerPetals.length >= bloom.innerCount;
    const ring = outer ? bloom.outerPetals : bloom.innerPetals;
    const variant = Phaser.Math.Between(1, 3);
    const sprite = scene.add.image(bloom.x, bloom.y, `bloom-${bloom.style.name}-petal-${variant}`)
        .setOrigin(0.5, 0.96)
        .setDepth(outer ? -0.6 : -0.35);
    const length = bloom.diameter * (outer ? 0.38 : 0.35) * Phaser.Math.FloatBetween(0.94, 1.06);
    ring.push({
        sprite,
        scale: length / sprite.height,
        rootRadius: bloom.diameter * (outer ? 0.18 : 0.135) + Phaser.Math.FloatBetween(-2, 2),
        tilt: Phaser.Math.FloatBetween(-0.06, 0.06)
    });

    // Spread the petals as the ring fills. Offset the outer row so it peeks through the inner one.
    const startAngle = bloom.direction + (outer ? Math.PI / bloom.innerCount : 0);
    const spacing = Math.PI * 2 / ring.length;
    ring.forEach((petal, index) => {
        const angle = startAngle + spacing * index + petal.tilt;
        const x = bloom.x + Math.cos(angle) * petal.rootRadius;
        const y = bloom.y + Math.sin(angle) * petal.rootRadius;
        const rotation = angle + Math.PI / 2;

        if (petal.sprite === sprite) {
            sprite.setPosition(x, y).setRotation(rotation).setScale(petal.scale * 0.55).setAlpha(0);
        }
        scene.tweens.killTweensOf(petal.sprite);
        scene.tweens.add({
            targets: petal.sprite,
            x,
            y,
            rotation: petal.sprite.rotation + Phaser.Math.Angle.Wrap(rotation - petal.sprite.rotation),
            scale: petal.scale,
            alpha: 1,
            duration: 380,
            ease: 'Sine.easeOut'
        });
    });
}
