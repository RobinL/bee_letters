import letterManifest from './generated/letterManifest.json' with { type: 'json' };

// DfE Letters and Sounds, Phases Two and Three. The game uses q for its qu words.
export const CURRICULUM_LETTER_ORDER = [
    's', 'a', 't', 'p', 'i', 'n', 'm', 'd', 'g', 'o',
    'c', 'k', 'e', 'u', 'r', 'h', 'b', 'f', 'l',
    'j', 'v', 'w', 'x', 'y', 'z', 'q'
];

// DfE Letters and Sounds, Phase Three, following the single-letter sets.
export const PHONICS_PATTERN_ORDER = [
    'ch', 'sh', 'th', 'ng', 'ai', 'ee', 'igh', 'oa', 'oo', 'ar',
    'or', 'ur', 'ow', 'oi', 'ear'
];

// ===========================================
// GAME CONFIGURATION
// ===========================================

// ----- Layout -----
export const SIDEBAR_RATIO = 0.25;  // Flower zone takes 25% of screen width
export const DROP_DISTANCE = 120;    // How close item needs to be to flower center to register

// ----- Bee Flight Settings -----
export const BEE_FLIGHT_DURATION = 30000;   // How long the bee flies (ms)
export const ORBIT_PERIOD = 2100;           // Time for one circular flight (ms)

// ----- Music Settings -----
export const MUSIC_DEFAULT_VOLUME = 0.15;  // Default volume (0-1), 30% is a nice low level
// Speech should sit clearly above background music
export const VOICE_DEFAULT_VOLUME = 1.0;   // Default volume for voiceovers

// ----- Letter Items -----
// Generated at dev/build time from src/assets/images/items and public/assets/voice
export const LETTER_ITEMS = letterManifest.items;
export const LETTER_ITEM_VOICES = letterManifest.itemVoices;
export const STANDALONE_VOICES = letterManifest.standaloneVoices;

export const AVAILABLE_SOUNDS = [...CURRICULUM_LETTER_ORDER, ...PHONICS_PATTERN_ORDER]
    .filter(sound => LETTER_ITEMS[sound]?.length);
