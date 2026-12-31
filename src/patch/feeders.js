// Pin each seed tray to its own painting. The visitors brake over the
// fence before dropping onto the sill, clear of the pictures on the lawn.
const sills = {
    allotment: { x: 669, y: 158 },
    'potting-shed': { x: 648, y: 172 },
    boathouse: { x: 680, y: 164 }
};

export function feederPath(setting) {
    const sill = sills[setting];
    return side => {
        const u = Math.abs(side);
        const arc = Math.sin(Math.PI * u);
        return {
            x: sill.x + side * (192 + u * 221),
            y: sill.y - (sill.y + 65) * u * u - 69 * arc * arc - 16 * Math.sin(4 * Math.PI * u) * (1 - u)
        };
    };
}
