"""Verify the entire film before preparing a local preview of the twelve exports."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import wave

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / ".captures/render"
ENCODED = ROOT / ".captures/encoded"
PREVIEW = ROOT / "preview"
FFMPEG = os.environ.get("FFMPEG", "ffmpeg")
CHECKPOINTS = (1, 8, 11, 14, 15, 17, 19, 21, 23, 27.5, 29.5, 31, 34, 37, 39.5, 40.5, 42, 44, 45.5, 46)
MARKERS = (109, 177, 243, 333, 618, 642, 717, 766, 778, 816, 899, 1221, 1399, 1465)


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def require(condition, message):
    if not condition:
        raise ValueError(message)


def ff(*args):
    return subprocess.check_output([FFMPEG, "-v", "error", "-xerror", "-nostdin", *args])


def check_picture(movie, lang):
    header = subprocess.run(
        [FFMPEG, "-hide_banner", "-i", movie], capture_output=True, text=True
    ).stderr
    required = ("Duration: 00:00:49.00", "1920x1080", "30 fps", "Video: h264",
                "Audio: aac", "48000 Hz, stereo")
    require(all(field in header for field in required), header)
    data = movie.read_bytes()
    require(data.index(b"moov") < data.index(b"mdat"), "Expected fast start")
    progress = ff("-i", movie, "-progress", "pipe:1", "-nostats", "-f", "null", "-")
    info = dict(line.split("=", 1) for line in progress.decode().splitlines() if "=" in line)
    require(int(info["frame"]) == 1470 and int(info["dup_frames"]) == int(info["drop_frames"]) == 0,
            f"Unexpected decoded frames for {movie}")
    packets = ff("-i", movie, "-map", "0:v:0", "-c:v", "copy", "-f", "framecrc", "-").decode().splitlines()
    numerator, denominator = map(int, next(x for x in packets if x.startswith("#tb")).split(":")[1].split("/"))
    pts = sorted(int(line.split(",")[2]) for line in packets if not line.startswith("#"))
    require(len(pts) == 1470 and all(t * numerator * 30 == n * denominator for n, t in enumerate(pts)),
            f"Unexpected timestamps for {movie}")

    def pixels(path, *seek):
        buf = ff(*seek, "-i", path, "-frames:v", "1", "-vf", "scale=480:270:flags=area",
                 "-pix_fmt", "gray", "-f", "rawvideo", "pipe:1")
        return np.frombuffer(buf, dtype=np.uint8).astype(float).reshape(270, 480)

    errors = []
    for frame in MARKERS:
        reference = pixels(CACHE / f"{lang}-{frame}.jpg")
        actual = pixels(movie, "-ss", str(frame / 30))
        errors.append(float(np.mean(abs(reference - actual))))
    require(max(errors) < 6, f"Picture mismatch for {lang}: {errors}")
    return round(max(errors), 4)


def check_audio(movie, wav):
    raw = ff("-i", movie, "-vn", "-ac", "2", "-ar", "48000", "-f", "f32le", "-")
    decoded = np.frombuffer(raw, dtype="<f4").reshape(-1, 2)
    with wave.open(str(wav)) as stream:
        require(stream.getparams()[:4] == (2, 2, 48000, 2352000), f"Invalid WAV {wav}")
        source = np.frombuffer(stream.readframes(stream.getnframes()), dtype="<i2").reshape(-1, 2) / 32768
    require(len(source) <= len(decoded) < len(source) + 1024, f"Unexpected AAC padding in {movie}")
    peaks, lags = [], []
    # Compare half-second windows to the stereo master, including the quiet beats.
    for t in CHECKPOINTS:
        i = round(t * 48000)
        a = source[i:i+24000].mean(axis=1)
        b = decoded[i:i+24000].mean(axis=1)
        corr = np.fft.irfft(np.fft.rfft(a, 65536) * np.fft.rfft(b, 65536).conj())
        corr /= np.sqrt((a @ a) * (b @ b))
        idx = int(corr.argmax())
        lag = abs(idx if idx < 32768 else idx - 65536)
        require(lag <= 1 and corr[idx] > .94, f"Audio mismatch in {movie} at {t} s")
        peaks.append(float(corr[idx]))
        lags.append(lag)
    audio = ff("-i", movie, "-map", "0:a:0", "-c:a", "copy", "-f", "adts", "pipe:1")
    return dict(checkpoints=len(peaks), maxAudioLagSamples=max(lags), minCorrelation=round(min(peaks), 6),
                aacSha256=hashlib.sha256(audio).hexdigest())


def verify(lang, script, media, manifest):
    movie = ENCODED / f"the-third-star-{lang}.mp4"
    wav = ROOT / f"assets/audio/{lang}.wav"
    vtt = CACHE / f"{lang}.vtt"
    wav_sha = digest(wav)
    require(wav_sha == manifest["files"][f"audio/{lang}.wav"]["sha256"], f"Changed master {wav}")
    cues = vtt.read_text(encoding="utf-8")
    require(cues.count(" --> ") == 20 and cues.count("<v Caffold PM>") == 7
            and all(line in cues for line in script["lines"]), f"Invalid captions for {lang}")
    take = media["meta"][lang]
    require(take["commit"] == media["commit"] and take["locale"] == lang, f"Wrong capture for {lang}")
    mae = check_picture(movie, lang)
    stats = check_audio(movie, wav)
    print(lang, movie.stat().st_size, stats["minCorrelation"], stats["maxAudioLagSamples"], mae, flush=True)
    return dict(locale=lang, title=script["title"], file=movie.name, vtt=vtt.name, bytes=movie.stat().st_size,
                sha256=digest(movie), sourceWavSha256=wav_sha, width=1920, height=1080, frames=1470,
                seconds=49, fps=30, audioHz=48000, channels=2, frameMAE=mae, productCommit=media["commit"],
                buildId=take["build"], vttSha256=digest(vtt), **stats)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--compare", type=Path, help="Optional reference folder for exact MP4 and VTT checks")
    args = parser.parse_args()
    media = read_json(CACHE / "media.json")
    scripts = read_json(ROOT / "locales/dialogue.json")
    manifest = read_json(ROOT / "assets/manifest.json")
    require(media["commit"] == read_json(ROOT.parent / "caffold.lock.json")["commits"]["walk"], "Product pin changed")
    require(len(scripts) == 12 and set(scripts) == set(media["meta"]), "Missing language")
    expected = {f"the-third-star-{lang}.mp4" for lang in scripts}
    require({p.name for p in ENCODED.glob("*.mp4")} == expected, "Wrong export set")
    rows = [verify(lang, script, media, manifest) for lang, script in scripts.items()]
    require(len({r["sha256"] for r in rows}) == 12, "Duplicate exports")
    if args.compare:
        for row in rows:
            for name, key in [("file", "sha256"), ("vtt", "vttSha256")]:
                path = args.compare / row[name]
                require(row[key] == digest(path), f"Different from reference {path}")
        print("All MP4 and WebVTT bytes match the supplied reference.")
    PREVIEW.mkdir(exist_ok=True)
    for row in rows:
        for path, key in [(ENCODED / row["file"], "sha256"), (CACHE / row["vtt"], "vttSha256")]:
            temp = PREVIEW / (path.name + ".part")
            shutil.copyfile(path, temp)
            require(digest(temp) == row[key], f"Preview mismatch for {path}")
            temp.replace(PREVIEW / path.name)
    (PREVIEW / "mp4.json").write_text(json.dumps(rows, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    shutil.copyfile(ROOT / "player/index.html", PREVIEW / "index.html")
    print("Verified", len(rows), "editions in", PREVIEW, sum(r["bytes"] for r in rows), "bytes")


if __name__ == "__main__":
    main()
