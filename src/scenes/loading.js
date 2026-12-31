// A flower fills, petal by petal, as the selected illustrations and sounds
// arrive. Works on the first visit, before we have any textures to draw.
export function showLoading(scene, message) {
    const x = scene.scale.width / 2, y = scene.scale.height / 2;
    scene.cameras.main.setBackgroundColor('#fff8e8');
    const label = scene.add.text(x, y + 94, message, {
        fontFamily: 'Andika, sans-serif', fontSize: '38px', color: '#234d3a'
    }).setOrigin(0.5);
    const petals = Array.from({ length: 12 }, (_, i) => {
        const angle = Math.PI * i / 6;
        return scene.add.ellipse(x + Math.sin(angle) * 42, y - 36 - Math.cos(angle) * 42,
            30, 59, 0xede6ca).setRotation(angle);
    });
    const heart = scene.add.circle(x, y - 36, 28, 0xf9b528).setStrokeStyle(3, 0xc67e25);
    const colour = progress => {
        petals.forEach((petal, i) => {
            if (i < progress * petals.length) petal.setFillStyle(i % 2 ? 0xffce55 : 0xffde79);
        });
    };
    scene.load.on('progress', colour);
    scene.load.once('complete', () => {
        scene.load.off('progress', colour);
        for (const part of [label, heart, ...petals]) part.destroy();
    });
    return label;
}
