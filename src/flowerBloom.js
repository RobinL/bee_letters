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
const singleFamilyBlooms = [
    { name: 'daisy', centre: 0.41, rings: [12] },
    { name: 'sunflower', centre: 0.46, rings: [13, 12] },
    { name: 'poppy', centre: 0.36, rings: [6] },
    { name: 'cosmos', centre: 0.34, rings: [7], inset: 0.045 },
    { name: 'marigold', centre: 0.38, rings: [8, 7], inset: 0.04 },
    { name: 'cornflower', centre: 0.34, rings: [8, 9], inset: 0.065 },
    { name: 'anemone', centre: 0.37, rings: [6] },
    { name: 'dahlia', centre: 0.32, rings: [11, 9] },
    { name: 'zinnia', centre: 0.39, rings: [9, 8] },
    { name: 'clematis', centre: 0.37, rings: [8], inset: 0.02 },
    { name: 'geranium', centre: 0.36, rings: [6], inset: 0.065 },
    { name: 'hellebore', centre: 0.35, rings: [6], inset: 0.055 },
    { name: 'ranunculus', centre: 0.44, rings: [8, 7], inset: 0.045 },
    { name: 'coreopsis', centre: 0.37, rings: [12], inset: 0.015 },
    { name: 'flax', centre: 0.33, rings: [6], inset: 0.055 }
];

// Recipes list the repeating petal sequence for each ring, from the outside in.
const patternedBlooms = [
    {
        name: 'blue-and-gold', centreFamily: 'sunflower', centre: 0.39, rings: [12], inset: 0.035,
        palette: [['flax-petal-3', 'coreopsis-petal-1']]
    },
    {
        name: 'berry-and-cream', centreFamily: 'anemone', centre: 0.36, rings: [8], inset: 0.055,
        palette: [['anemone-petal-2', 'geranium-petal-2']]
    },
    {
        name: 'peach-and-plum', centreFamily: 'ranunculus', centre: 0.37, rings: [10, 8], inset: 0.035,
        palette: [['dahlia-petal-2', 'dahlia-petal-1'], ['ranunculus-petal-1']]
    },
    {
        name: 'pink-and-sage', centreFamily: 'hellebore', centre: 0.36, rings: [8], inset: 0.055,
        palette: [['cosmos-petal-3', 'hellebore-petal-2']]
    },
    {
        name: 'blue-and-lilac', centreFamily: 'flax', centre: 0.34, rings: [10], inset: 0.055,
        palette: [['clematis-petal-3', 'cornflower-petal-1']]
    },
    {
        name: 'coral-and-gold', centreFamily: 'coreopsis', centre: 0.39, rings: [9], inset: 0.045,
        palette: [['poppy-petal-1', 'coreopsis-petal-2', 'zinnia-petal-3']]
    },
    {
        name: 'scarlet-and-amber', centreFamily: 'marigold', centre: 0.4, rings: [10, 7], inset: 0.05,
        palette: [['marigold-petal-1', 'marigold-petal-3'], ['geranium-petal-1']]
    },
    {
        name: 'white-and-violet', centreFamily: 'clematis', centre: 0.36, rings: [10], inset: 0.045,
        palette: [['anemone-petal-1', 'clematis-petal-1']]
    }
];

export const BLOOM_STYLES = [...singleFamilyBlooms, ...patternedBlooms];

const FULL_TURN = Math.PI * 2;
const PETAL_TRANSITION_MS = 320;

export function chooseOpeningBlooms() {
    const singleFamily = Phaser.Utils.Array.GetRandom(singleFamilyBlooms);
    const patterned = Phaser.Utils.Array.GetRandom(patternedBlooms);
    const otherStyles = BLOOM_STYLES.filter(style => style !== singleFamily && style !== patterned);
    return Phaser.Utils.Array.Shuffle([singleFamily, patterned, Phaser.Utils.Array.GetRandom(otherStyles)]);
}

export function createBloom(scene, x, y, diameter, style, random) {
    // One local coordinate system lets a half-open flower move from the
    // column to the row when the phone turns, even during a petal swap.
    const sprite = scene.add.image(0, 0, centreTexture(style));
    const head = scene.add.container(x, y, [sprite]);
    const flower = { sprite, head, x, y, diameter, radius: diameter / 2, style, petals: [], bloom: null };
    setCentre(flower, style);
    for (const slot of arrangePetals(style, random)) {
        addPetal(scene, flower, slot, false);
    }
    return flower;
}

function setCentre(flower, style) {
    flower.sprite.setTexture(centreTexture(style));
    flower.sprite.setScale(flower.diameter * style.centre / Math.max(flower.sprite.width, flower.sprite.height));
}

export function centreTexture(style) {
    return `bloom-${style.centreFamily ?? style.name}-centre`;
}

export function startBloom(flower, startAngle, flowers, random) {
    const occupiedStyles = flowers.flatMap(other => [other.style, other.bloom?.style]);
    const styles = BLOOM_STYLES.filter(style => !occupiedStyles.includes(style));
    const style = Phaser.Utils.Array.GetRandom(styles);
    const upcoming = arrangePetals(style, random).map(slot => ({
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

export function arrangePetals(style, random = Math.random) {
    const rotation = random() * FULL_TURN;
    const pick = () => 1 + Math.floor(random() * 3);
    const dominant = pick();
    return style.rings.flatMap((count, ring) => {
        const palette = style.palette?.[ring];
        return Array.from({ length: count }, (_, index) => {
            const variant = palette
                ? palette[index % palette.length]
                : `${style.name}-petal-${random() < 0.65 ? dominant : pick()}`;
            return {
                angle: rotation + FULL_TURN * (index + ring * 0.5) / count + random() * 0.08 - 0.04,
                ring,
                texture: `bloom-${variant}`
            };
        });
    });
}

export function paintBloomPetals(scene, flower, bloom, travelledAngle, animate = true) {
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
            if (!animate) {
                petal.sprite.destroy();
                continue;
            }
            scene.tweens.add({
                targets: petal.sprite,
                scale: petal.sprite.scaleX * 0.55,
                alpha: 0,
                duration: PETAL_TRANSITION_MS,
                ease: 'Sine.easeIn',
                onComplete: () => petal.sprite.destroy()
            });
        }
        addPetal(scene, flower, slot, animate);
    }
}

// Shared by the animated letter flowers and their smaller copies in the garden.
export function petalSize(style, diameter, ring, aspect, variation) {
    const inset = style.inset ?? 0;
    const root = diameter * ((ring ? 0.1 : 0.115) - inset);
    const length = diameter * ((ring ? 0.27 : 0.39) + inset) * variation;
    const diagonal = Math.hypot(1, aspect / 2);
    return { root, height: Math.min(length, (diameter / 2 - root) / diagonal) };
}

function addPetal(scene, flower, { angle, ring, texture }, animate) {
    const sprite = scene.add.image(0, 0, texture);
    const { root, height } = petalSize(flower.style, flower.diameter, ring,
        sprite.width / sprite.height, Phaser.Math.FloatBetween(0.95, 1.05));
    const x = Math.cos(angle) * root;
    const y = Math.sin(angle) * root;
    sprite.setPosition(x, y)
        .setOrigin(0.5, 1)
        .setRotation(angle + Math.PI / 2)
        .setDepth(ring ? -0.35 : -0.6);
    flower.head.addAt(sprite, ring ? flower.head.length - 1 : 0);
    const scale = height / sprite.height;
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
