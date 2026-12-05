import JSZip from 'jszip';
import { groups, items } from './items.js';
import { openTakes, readTakes, saveTake } from './storage.js';
import { createPlayer, createWave } from './player.js';
import './style.css';

const $ = id => document.getElementById(id);
const group = $('group');
const search = $('search');
const pending = $('pending');
const soundList = $('sounds');
const record = $('record');
const importButton = $('import');
const fileInput = $('audio-file');
const exportButton = $('export');
const playOriginal = $('play-original');
const playTake = $('play-take');
const drawOriginal = createWave($('original-wave'), $('original-duration'), '#9c7134');
const drawTake = createWave($('take-wave'), $('take-duration'), '#477b60');
const player = createPlayer(updatePlaybackButtons, message => setStatus(message, true));

let takes = new Map();
let current;
let takeUrl;
let originalPreview;
let takePreview;
let database;
let ready = false;
let phase = '';
let recorder;
let exporting = false;
let playing = '';
let comparing = false;

const assetUrl = item => new URL(`assets/${item.path.split('/').map(encodeURIComponent).join('/')}`, document.baseURI).href;

const originalClip = () => ({ kind: 'original', url: assetUrl(current), preview: originalPreview });
const takeClip = () => ({ kind: 'take', url: takeUrl, preview: takePreview });

function inCollection(item) {
    const query = search.value.trim().toLowerCase();
    return item.group === group.value && `${item.label} ${item.path}`.toLowerCase().includes(query);
}

function visibleItems() {
    return items.filter(item => inCollection(item) && (!pending.checked || !takes.has(item.path) || item === current));
}

function nextUnrecorded() {
    const index = items.indexOf(current);
    return [...items.slice(index + 1), ...items.slice(0, index + 1)].find(item => !takes.has(item.path));
}

function setStatus(message, isError = false) {
    $('status').textContent = message;
    $('status').classList.toggle('error', isError);
}

function updatePlaybackButtons(kind = playing) {
    playing = kind;
    if (!playing) comparing = false;
    playOriginal.querySelector('.play-label').textContent = kind === 'original' ? '■ Stop original' : '▶ Play original';
    playTake.querySelector('.play-label').textContent = kind === 'take' ? '■ Stop new take' : '▶ Play new take';
    $('compare').firstChild.textContent = comparing ? 'Stop comparison ' : 'Play both in order ';
}

function renderList() {
    const visible = visibleItems();
    const index = visible.indexOf(current);
    const total = items.filter(item => takes.has(item.path)).length;
    const percent = Math.round(total / Math.max(1, items.length) * 100);
    $('progress').max = Math.max(1, items.length);
    $('progress').value = total;
    $('progress-text').textContent = `${total} of ${items.length} recorded`;
    $('progress-percent').textContent = `${percent}%`;
    $('position').textContent = index === -1 ? 'No sound selected' : `Sound ${index + 1} of ${visible.length}`;
    $('result-count').textContent = `${visible.length} ${visible.length === 1 ? 'sound' : 'sounds'}`;
    $('export-count').textContent = total || '';
    exportButton.disabled = !total || exporting;

    const focusedPath = soundList.contains(document.activeElement) && document.activeElement.dataset.path;
    soundList.replaceChildren(...visible.map(item => {
        const row = document.createElement('li');
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'sound-row';
        button.dataset.path = item.path;
        button.textContent = item.label;
        button.disabled = Boolean(phase);
        if (item === current) button.setAttribute('aria-current', 'true');
        if (takes.has(item.path)) {
            const badge = document.createElement('span');
            badge.className = 'saved';
            badge.textContent = '✓ Saved';
            button.append(badge);
        }
        button.onclick = () => select(item, true);
        row.append(button);
        if (item.path === focusedPath) queueMicrotask(() => button.focus({ preventScroll: true }));
        return row;
    }));
    if (!visible.length) {
        const empty = document.createElement('li');
        empty.className = 'empty';
        empty.textContent = 'No sounds match these filters.';
        soundList.append(empty);
    }

    const locked = Boolean(phase);
    group.disabled = search.disabled = pending.disabled = locked;
    $('previous').disabled = locked || index < 1;
    $('next').disabled = locked || index === -1 || index === visible.length - 1;
    const nextPending = nextUnrecorded();
    $('next-pending').disabled = locked || !nextPending || nextPending === current;
    record.disabled = !ready || !current || (locked && phase !== 'recording');
    importButton.disabled = !ready || !current || locked;
    playOriginal.disabled = !current || locked;
    playTake.disabled = $('compare').disabled = !takeUrl || locked;
    $('download').disabled = !takeUrl || locked;
    record.classList.toggle('is-recording', phase === 'recording');
    $('record-label').textContent = phase === 'recording' ? 'Stop recording' : takeUrl ? 'Record again' : 'Record new take';
}

function refreshTake() {
    if (takeUrl) URL.revokeObjectURL(takeUrl);
    const blob = current && takes.get(current.path);
    takeUrl = blob ? URL.createObjectURL(blob) : '';
    takePreview = drawTake(takeUrl, blob);
}

function select(item, scroll = false) {
    if (phase) return;
    if (item !== current) {
        player.clear();
        current = item;
        $('cue').hidden = !item;
        if (item) {
            $('cue-title').textContent = item.label;
            $('cue-group').textContent = groups.find(entry => entry.id === item.group).label;
            $('asset-path').textContent = `assets/${item.path}`;
            $('cue-letter').textContent = item.letter?.toUpperCase() ?? '♫';
            const picture = $('picture');
            picture.hidden = true;
            $('cue-letter').hidden = false;
            item.loadImage?.().then(url => {
                if (item !== current) return;
                picture.src = url;
                picture.hidden = false;
                $('cue-letter').hidden = true;
            }).catch(() => {});
        }
        originalPreview = drawOriginal(item && assetUrl(item));
        refreshTake();
        if (ready) showTakeStatus();
    }
    renderList();
    if (scroll) {
        const row = soundList.querySelector('[aria-current]');
        if (row) {
            const rowBounds = row.getBoundingClientRect();
            const listBounds = soundList.getBoundingClientRect();
            if (rowBounds.top < listBounds.top) soundList.scrollTop += rowBounds.top - listBounds.top;
            if (rowBounds.bottom > listBounds.bottom) soundList.scrollTop += rowBounds.bottom - listBounds.bottom;
        }
    }
}

function showTakeStatus() {
    if (!current) {
        setStatus('Select a sound to record or import audio.');
    } else if (takes.has(current.path)) {
        setStatus('Normalised take saved in this browser.');
    } else {
        setStatus('New takes are normalised and saved in this browser.');
    }
}

function filter() {
    const matches = items.filter(item => inCollection(item) && (!pending.checked || !takes.has(item.path)));
    select(matches.includes(current) ? current : matches[0]);
    soundList.scrollTop = 0;
}

function navigate(direction) {
    if (phase) return;
    const visible = visibleItems();
    const item = visible[visible.indexOf(current) + direction];
    if (item) select(item, true);
}

function advance() {
    if (phase) return;
    const item = nextUnrecorded();
    if (!item || item === current) return;
    if (!inCollection(item)) {
        group.value = item.group;
        search.value = '';
    }
    select(item, true);
    if (ready) record.focus({ preventScroll: true });
}

function compare() {
    if ($('compare').disabled) return;
    if (comparing) {
        player.stop();
        return;
    }
    player.play(originalClip(), takeClip());
    comparing = true;
    updatePlaybackButtons();
}

function setPhase(value, message) {
    phase = value;
    renderList();
    setStatus(message);
}

async function processTake(blob) {
    const item = current;
    setPhase('processing', 'Normalising audio…');
    try {
        const format = item.fileName.endsWith('.mp3') ? 'mp3' : 'webm';
        const url = new URL(`__normalise-audio/${format}`, document.baseURI);
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'X-Bee-Studio': '1' },
            body: blob
        });
        if (!response.ok) throw new Error(response.status === 422
            ? await response.text()
            : 'The studio could not process the audio.');
        const take = await response.blob();
        if (take.type !== (format === 'mp3' ? 'audio/mpeg' : 'audio/webm')) {
            throw new Error('Start the studio with its Vite dev or preview command to process recordings.');
        }
        try {
            await saveTake(database, item.path, take);
        } catch {
            throw new Error('The browser could not save this take. Check that local storage is available.');
        }
        takes.set(item.path, take);
        refreshTake();
        showTakeStatus();
    } catch (error) {
        setStatus(error.message, true);
    } finally {
        phase = '';
        renderList();
    }
}

async function toggleRecording() {
    if (phase === 'recording') {
        if (recorder.state === 'recording') recorder.stop();
        return;
    }
    if (record.disabled) return;

    player.clear();
    setPhase('starting', 'Opening microphone…');
    let stream;
    try {
        stream = await navigator.mediaDevices.getUserMedia({
            audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }
        });
        const chunks = [];
        const capture = new MediaRecorder(stream);
        recorder = capture;
        capture.ondataavailable = event => {
            if (event.data.size) chunks.push(event.data);
        };
        capture.onerror = () => {
            if (recorder !== capture) return;
            recorder = undefined;
            stream.getTracks().forEach(track => track.stop());
            setPhase('', 'Recording stopped because the microphone could not be read.');
            $('status').classList.add('error');
        };
        capture.onstop = () => {
            stream.getTracks().forEach(track => track.stop());
            if (recorder !== capture) return;
            recorder = undefined;
            void processTake(new Blob(chunks, { type: capture.mimeType }));
        };
        capture.start();
        setPhase('recording', 'Recording… Press Space to stop.');
    } catch {
        stream?.getTracks().forEach(track => track.stop());
        recorder = undefined;
        phase = '';
        renderList();
        setStatus('Could not access the microphone. Check browser permission or import an audio file.', true);
    }
}

function download(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

async function exportTakes() {
    if (exportButton.disabled) return;
    exporting = true;
    exportButton.disabled = true;
    try {
        const zip = new JSZip();
        for (const item of items) {
            const take = takes.get(item.path);
            if (take) zip.file(`assets/${item.path}`, take);
        }
        download(await zip.generateAsync({ type: 'blob' }), 'bee-letters-takes.zip');
    } catch {
        setStatus('Could not create the ZIP. Your takes are still saved in this browser.', true);
    } finally {
        exporting = false;
        renderList();
    }
}

for (const entry of groups) group.add(new Option(entry.label, entry.id));
group.onchange = search.oninput = pending.onchange = filter;
$('previous').onclick = () => navigate(-1);
$('next').onclick = () => navigate(1);
$('next-pending').onclick = advance;
playOriginal.onclick = () => player.play(originalClip());
playTake.onclick = () => player.play(takeClip());
$('compare').onclick = compare;
record.onclick = toggleRecording;
importButton.onclick = () => fileInput.click();
fileInput.onchange = () => {
    const file = fileInput.files[0];
    fileInput.value = '';
    if (file && !importButton.disabled) {
        player.clear();
        void processTake(file);
    }
};
$('download').onclick = () => download(takes.get(current.path), current.fileName);
exportButton.onclick = exportTakes;

document.addEventListener('keydown', event => {
    if (event.repeat || event.metaKey || event.ctrlKey || event.altKey || event.target.closest('input, select, textarea, [contenteditable]')) return;
    const shortcuts = {
        ' ': () => {
            void toggleRecording();
        },
        '1': () => playOriginal.click(),
        '2': () => playTake.click(),
        c: compare,
        n: advance,
        ArrowLeft: () => navigate(-1),
        ArrowRight: () => navigate(1)
    };
    const action = shortcuts[event.key] || shortcuts[event.key.toLowerCase()];
    if (!action || (event.key === ' ' && event.target.closest('button') && phase !== 'recording')) return;
    event.preventDefault();
    action();
});

async function initialise() {
    select(items.find(inCollection));
    try {
        database = await openTakes();
        takes = await readTakes(database);
        ready = true;
        refreshTake();
        showTakeStatus();
    } catch {
        setStatus('Local recording storage is unavailable. Check your browser settings.', true);
    }
    renderList();
}

void initialise();
