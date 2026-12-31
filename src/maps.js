// Keep Phaser and all four landscapes out of the interactive picker.
export const maps = {
    garden: {
        name: 'Garden', title: 'You grew a garden!',
        load: () => import('./garden/Garden.js')
    },
    reef: {
        name: 'Coral reef', title: 'You grew a reef!', hint: 'Tap reef life · Tap water for plankton',
        panel: 'reef-panel', load: () => import('./reef/Reef.js')
    },
    patch: {
        name: 'Veg patch', title: 'You grew a veg patch!', hint: 'Tap fruit, swipe a row or tap the basket',
        panel: 'patch-panel', load: () => import('./patch/VegetablePatch.js')
    },
    jungle: {
        name: 'Jungle', title: 'You grew a jungle!', hint: 'Explore your jungle',
        load: () => import('./jungle/Jungle.js')
    }
};

export const habitats = ['river', 'creek', 'canopy'];

export function directPlay(query) {
    const id = new URLSearchParams(query).get('play');
    if (habitats.includes(id)) return { map: 'jungle', background: id };
    const map = ({ coral: 'reef', veg: 'patch' })[id] ?? id;
    if (Object.hasOwn(maps, map)) return { map, background: map === 'jungle' ? 'river' : undefined };
}
