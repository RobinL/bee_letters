import { launch } from './launch.js';
import { createVoice, warmVoices } from './voice.js';
import { directPlay } from './maps.js';
import { soundPicker } from './scenes/Menu.js';

launch(soundPicker, directPlay(location.search), { createVoice, warmVoices });
