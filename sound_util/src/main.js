import JSZip from 'jszip';
import { groups, items, reviewItems } from './items.js';
import { openTakes, readTakes, saveTake } from './storage.js';
import { readReview, reviewActions, reviewExport, saveReview } from './reviews.js';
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
const reviewChoices = [...document.querySelectorAll('.review-choices button')];
const reviewNotes = $('review-notes');
const reviewable = new Set(reviewItems);
const drawOriginal = createWave($('original-wave'), $('original-duration'), '#9c7134');
const drawTake = createWave($('take-wave'), $('take-duration'), '#477b60');
const player = createPlayer(updatePlaybackButtons, message => setStatus(message, true));

let takes = new Map();
const reviews = new Map();
let reviewStorageAvailable = true;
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
    return items.filter(item => inCollection(item) && (!pending.checked || !hasRecording(item) || item === current));
}

function hasRecording(item) {
    return takes.has(item.path) || (item.group === 'phonics' && item.original);
}

function nextPending(queue, isPending) {
    const index = queue.indexOf(current);
    return [...queue.slice(index + 1), ...queue.slice(0, index + 1)].find(isPending);
}

function nextUnrecorded() {
    return nextPending(items.filter(item => item.group === group.value), item => !hasRecording(item));
}

function nextUnreviewed() {
    return nextPending(reviewItems, item => !reviews.has(item.picturePath));
}

function setReviewStatus(message, error = false) {
    const status = $('review-status');
    status.textContent = message;
    status.hidden = !message;
    status.classList.toggle('error', error);
}

function showReview(item) {
    $('picture-review').hidden = !reviewable.has(item);
    if (!reviewable.has(item)) return;

    const review = reviews.get(item.picturePath);
    for (const button of reviewChoices) {
        button.setAttribute('aria-pressed', String(button.dataset.review === review?.action));
    }
    $('review-detail').textContent = review
        ? reviewActions[review.action]
        : 'Choose what to do with this picture.';
    $('review-notes-wrap').hidden = $('clear-review').hidden = !review;
    reviewNotes.value = review?.notes ?? '';
    reviewNotes.placeholder = review?.action === 'replace' ? 'Suggest a new word' : 'Add a note for this picture';
    setReviewStatus(reviewStorageAvailable ? '' : 'Picture reviews could not be read from this browser.', !reviewStorageAvailable);
}

function updateReview(review, refreshChoice) {
    if (!reviewable.has(current) || !reviewStorageAvailable || phase) return;
    try {
        saveReview(current, review);
        if (review) reviews.set(current.picturePath, review);
        else reviews.delete(current.picturePath);
    } catch {
        setReviewStatus('Could not save this choice in this browser.', true);
        return;
    }
    if (refreshChoice) {
        showReview(current);
        renderList();
    }
    setReviewStatus(review ? 'Saved in this browser.' : 'Choice cleared.');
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
    const collection = items.filter(item => item.group === group.value);
    const index = visible.indexOf(current);
    const total = collection.filter(hasRecording).length;
    const takeCount = collection.filter(item => takes.has(item.path)).length;
    const percent = Math.round(total / Math.max(1, collection.length) * 100);
    $('progress').max = Math.max(1, collection.length);
    $('progress').value = total;
    $('progress-text').textContent = `${total} of ${collection.length} recorded`;
    $('progress-percent').textContent = `${percent}%`;
    $('review-progress').hidden = group.value !== 'phonics';
    $('review-progress').textContent = `${reviews.size} of ${reviewItems.length} pictures reviewed`;
    $('position').textContent = index === -1 ? 'No sound selected' : `Sound ${index + 1} of ${visible.length}`;
    $('result-count').textContent = `${visible.length} ${visible.length === 1 ? 'sound' : 'sounds'}`;
    $('export-count').textContent = takeCount || '';
    exportButton.disabled = !takeCount || exporting;
    $('export-reviews').disabled = !reviews.size;

    const focusedPath = soundList.contains(document.activeElement) && document.activeElement.dataset.path;
    soundList.replaceChildren(...visible.map(item => {
        const row = document.createElement('li');
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'sound-row';
        button.dataset.path = item.path;
        button.textContent = item.group === 'phonics' && !item.loadImage ? `${item.label} · sound` : item.label;
        button.disabled = Boolean(phase);
        if (item === current) button.setAttribute('aria-current', 'true');
        const details = document.createElement('span');
        details.className = 'row-details';
        const review = reviews.get(item.picturePath);
        if (review) {
            const tag = document.createElement('span');
            tag.className = 'review-tag';
            tag.dataset.review = review.action;
            tag.textContent = review.action;
            details.append(tag);
        }
        if (hasRecording(item)) {
            const badge = document.createElement('span');
            badge.className = 'saved';
            badge.textContent = takes.has(item.path) ? '✓ Saved' : 'In game';
            details.append(badge);
        }
        if (details.childElementCount) button.append(details);
        button.onclick = () => {
            select(item, true);
            if (window.matchMedia('(max-width: 720px)').matches) $('editor').scrollIntoView({ block: 'start' });
        };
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
    const nextSound = nextUnrecorded();
    const nextPicture = nextUnreviewed();
    $('next-pending').disabled = locked || !nextSound || nextSound === current;
    $('next-unreviewed').disabled = locked || !nextPicture || nextPicture === current;
    for (const button of reviewChoices) button.disabled = locked || !reviewStorageAvailable;
    reviewNotes.disabled = $('clear-review').disabled = locked || !reviewStorageAvailable;
    record.disabled = !ready || !current || (locked && phase !== 'recording');
    importButton.disabled = !ready || !current || locked;
    playOriginal.disabled = !current?.original || locked;
    playTake.disabled = !takeUrl || locked;
    $('compare').disabled = !current?.original || !takeUrl || locked;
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
        $('original-take').hidden = $('compare').hidden = !item?.original;
        showReview(item);
        if (item) {
            $('cue-title').textContent = item.label;
            $('cue-group').textContent = item.group === 'phonics'
                ? (item.loadImage ? `Phonics · ${item.letter}` : 'Phonics · standalone sound')
                : groups.find(entry => entry.id === item.group).label;
            $('cue-example').hidden = !item.example;
            $('cue-example').textContent = item.example ? `As in ${item.example}` : '';
            $('asset-path').textContent = `assets/${item.path}`;
            $('cue-letter').textContent = item.group === 'phonics' ? item.letter : item.letter?.toUpperCase() ?? '♫';
            const picture = $('picture');
            $('picture-preview').hidden = true;
            $('cue-letter').hidden = false;
            item.loadImage?.().then(url => {
                if (item !== current) return;
                picture.src = url;
                picture.alt = item.label;
                $('picture-preview').hidden = false;
                $('cue-letter').hidden = true;
            }).catch(() => {});
        }
        originalPreview = drawOriginal(item?.original ? assetUrl(item) : '');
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
    const matches = items.filter(item => inCollection(item) && (!pending.checked || !hasRecording(item)));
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
    goToItem(item);
    if (ready) record.focus({ preventScroll: true });
}

function goToItem(item) {
    if (!inCollection(item)) search.value = '';
    group.value = item.group;
    if (hasRecording(item)) pending.checked = false;
    select(item, true);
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
        const collection = group.value;
        const zip = new JSZip();
        for (const item of items) {
            if (item.group !== collection) continue;
            const take = takes.get(item.path);
            if (take) zip.file(`assets/${item.path}`, take);
        }
        download(await zip.generateAsync({ type: 'blob' }),
            collection === 'phonics' ? 'bee-letters-phonics-takes.zip' : 'bee-letters-takes.zip');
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

for (const button of reviewChoices) {
    button.onclick = () => updateReview({ action: button.dataset.review, notes: reviewNotes.value }, true);
}
reviewNotes.oninput = () => {
    const review = reviews.get(current?.picturePath);
    if (review) updateReview({ ...review, notes: reviewNotes.value }, false);
};
$('clear-review').onclick = () => updateReview(undefined, true);
$('next-unreviewed').onclick = () => {
    const item = nextUnreviewed();
    if (item && item !== current) goToItem(item);
};
$('export-reviews').onclick = () => download(reviewExport(reviewItems, reviews), 'bee-letters-picture-review.json');
$('picture-background').onchange = event => {
    $('cue-art').dataset.background = event.target.value;
    $('preview-art').dataset.background = event.target.value;
};
$('picture-preview').onclick = () => {
    const picture = $('large-picture');
    picture.src = $('picture').src;
    picture.alt = current.label;
    $('preview-title').textContent = current.label;
    $('picture-dialog').showModal();
};

document.addEventListener('keydown', event => {
    if (event.repeat || event.metaKey || event.ctrlKey || event.altKey || event.target.closest('dialog, input, select, textarea, [contenteditable]')) return;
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
    try {
        for (const item of reviewItems) {
            const review = readReview(item);
            if (review) reviews.set(item.picturePath, review);
        }
    } catch {
        reviewStorageAvailable = false;
    }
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
