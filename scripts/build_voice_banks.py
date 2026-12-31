#!/usr/bin/env python3
"""Run from the repo with python3 scripts/build_voice_banks.py and FFmpeg.

Refresh src/generated/letterManifest.json with Vite first if the available
pictures or speech have changed. Only that manifest's recordings are used.
"""
import json
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[1]
GENERATED = ROOT / "src" / "generated"
VOICES = ROOT / "public" / "assets" / "voice"
OUTPUT = VOICES / "mp3"
# Signed, mono, 16-bit samples. Time every marker from decoded audio rather
# than estimating lengths from WebM timestamps or MP3 frame boundaries.
PCM = ["-ar", "32000", "-ac", "1", "-f", "s16le"]
BYTES_PER_MS = 32 * 2
SILENCE = bytes(110 * BYTES_PER_MS)


def ffmpeg(*args, data=None):
    return subprocess.run(
        ["ffmpeg", "-loglevel", "error", "-nostdin", *args],
        input=data, stdout=subprocess.PIPE, check=True,
    ).stdout


def bank(group, names, destination):
    audio = bytearray(SILENCE)
    markers = {}
    for name in names:
        source = VOICES / group / f"{name}.webm"
        clip = ffmpeg("-i", source, "-map", "0:a:0", *PCM, "pipe:1")
        if not clip:
            raise ValueError(f"Empty recording: {source}")
        # Leave a little silence inside each marker for MP3 decoder delay,
        # and a wider quiet gap outside it for HTML audio seeking.
        start = round(len(audio) / BYTES_PER_MS) - 20
        duration = round(len(clip) / BYTES_PER_MS) + 80
        markers[name] = [start, duration]
        audio.extend(clip)
        audio.extend(SILENCE * 2)
    ffmpeg(*PCM, "-i", "pipe:0", "-c:a", "libmp3lame", "-b:a", "64k",
           "-map_metadata", "-1", destination, data=audio)
    return markers


def main():
    manifest = json.loads((GENERATED / "letterManifest.json").read_text())
    groups = {"alphabet": manifest["standaloneVoices"], **manifest["itemVoices"]}
    OUTPUT.mkdir(exist_ok=True)
    with TemporaryDirectory(dir=OUTPUT) as folder:
        markers = {}
        for group, names in groups.items():
            if names:
                markers[group] = bank(group, names, Path(folder) / f"{group}.mp3")
        for path in Path(folder).glob("*.mp3"):
            path.replace(OUTPUT / path.name)
        (GENERATED / "voiceBanks.json").write_text(json.dumps(markers, indent=2) + "\n")
    print(f"Wrote {sum(map(len, markers.values()))} voices in {len(markers)} MP3s")


if __name__ == "__main__":
    main()
