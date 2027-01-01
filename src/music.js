import { MUSIC_DEFAULT_VOLUME } from './config.js';

// Stream the game's existing track. Keeping a full decoded song in the
// Web Audio cache costs much more than all the spoken words in a round.
const song = new Audio();
song.preload = 'none';
song.loop = true;
const toggle = document.getElementById('music');
const volume = document.getElementById('volume');
let playing = false;
let gain;
let previous = MUSIC_DEFAULT_VOLUME;

function level(value) {
    if (value > 0) previous = value;
    if (gain) gain.gain.value = value;
    else song.volume = value;
    song.muted = !value;
    volume.value = Math.round(value * 100);
    toggle.setAttribute('aria-pressed', String(value > 0));
}

function resume() {
    if (!playing || document.hidden || song.muted) {
        song.pause();
        return;
    }
    gain?.context.resume().catch(() => {});
    // Browsers sometimes require a fresh gesture after an interruption.
    if (song.paused) song.play().catch(() => {});
}

// A media element stays in its error state after a failed first request.
// Try again only on an explicit play or unmute gesture.
function playMusic() {
    if (song.error && !song.muted) song.load();
    resume();
}

export function startMusic() {
    if (!song.src) {
        song.src = document.body.classList.contains('maths') ? '../assets/music/music.mp3' : 'assets/music/music.mp3';
        // On iOS, HTMLMediaElement.volume can be read-only. A gain node
        // still lets us keep the narration louder than the accompaniment.
        if (window.AudioContext && song.volume !== MUSIC_DEFAULT_VOLUME) {
            try {
                const audio = new AudioContext();
                gain = audio.createGain();
                audio.createMediaElementSource(song).connect(gain).connect(audio.destination);
            } catch {
                gain = null;
            }
        }
        level(MUSIC_DEFAULT_VOLUME);
    }
    playing = true;
    playMusic();
}

export function stopMusic() {
    playing = false;
    song.pause();
}

level(MUSIC_DEFAULT_VOLUME);
volume.oninput = () => {
    const muted = song.muted;
    level(volume.valueAsNumber / 100);
    if (muted) playMusic();
    else resume();
};
toggle.onclick = () => {
    level(song.muted ? previous : 0);
    playMusic();
};
document.addEventListener('visibilitychange', resume);
window.addEventListener('pageshow', resume);
document.getElementById('board').addEventListener('pointerdown', resume);
