"""Run python3 scripts/voice_mp3.py after refreshing the letter manifest.

Only the spoken sounds and words used by the game need an MP3 fallback.
Commit the results so normal Vite builds do not require FFmpeg.
"""

import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "public/assets"


def main():
    manifest = json.loads((ROOT / "src/generated/letterManifest.json").read_text())
    groups = {"alphabet": manifest["standaloneVoices"], **manifest["itemVoices"]}
    for group, names in groups.items():
        folder = ASSETS / "voice-mp3" / group
        folder.mkdir(parents=True, exist_ok=True)
        for name in names:
            source = ASSETS / "voice" / group / f"{name}.webm"
            temp = folder / f"{name}.tmp.mp3"
            try:
                subprocess.run([
                    "ffmpeg", "-nostdin", "-loglevel", "error", "-y", "-i", str(source),
                    "-map", "0:a:0", "-map_metadata", "-1", "-ac", "1",
                    "-c:a", "libmp3lame", "-b:a", "80k", "-threads", "1", str(temp),
                ], check=True)
                temp.replace(folder / f"{name}.mp3")
            finally:
                temp.unlink(missing_ok=True)


if __name__ == "__main__":
    main()
