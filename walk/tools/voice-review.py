"""Print a listening sheet for Walk's single-speaker WebVTT cues and dry dialogue bus."""
import argparse
import array
import math
import json
import re
import sys
import wave
from pathlib import Path

WINDOW = 10  # ms


def stamp(value):
    if not re.fullmatch(r"[0-9]{2}:[0-5][0-9]:[0-5][0-9]\.[0-9]{3}", value):
        raise ValueError(f"Invalid WebVTT timestamp {value!r}")
    h, m, s, ms = map(int, re.split(r"[:.]", value))
    return ((h * 60 + m) * 60 + s) * 1000 + ms


def read_cues(path):
    header, *blocks = re.split(r"\n\s*\n", path.read_text(encoding="utf-8-sig").strip())
    if header.strip() != "WEBVTT" or not blocks:
        raise ValueError("Expected a Walk WebVTT file with speaker cues")
    last = 0
    for number, block in enumerate(blocks, 1):
        times, line = block.split("\n", 1)
        start, end = map(stamp, times.split(" --> "))
        match = re.fullmatch(r"<v ([^>]+)>(.+)</v>", line, re.DOTALL)
        if start < last or end <= start or not match or not match[2].strip():
            raise ValueError(f"Check cue {number} for ordering, speaker and text")
        yield number, start, end, match[1], " ".join(match[2].splitlines())
        last = end


def read_bus(path):
    with wave.open(str(path), "rb") as stream:
        if stream.getparams()[:3] != (2, 2, 48000):
            raise ValueError(f"{path} must be stereo PCM16 at 48 kHz")
        frames = stream.getnframes()
        samples = array.array("h", stream.readframes(frames))
    if sys.byteorder != "little":
        samples.byteswap()
    if not frames or len(samples) != frames * 2:
        raise ValueError(f"Empty or truncated PCM in {path}")
    return samples


def active_span(samples, a, b, floor):
    # Mix activity can include breaths or a nearby voice. It cannot verify words.
    active = []
    for t in range(a, b, WINDOW):
        end = min(t + WINDOW, b)
        part = samples[t * 96:end * 96]
        if sum(x*x for x in part) / len(part) >= floor:
            active.append((t, end))
    if not active:
        return "listen for silence"
    gap = max((right[0] - left[1] for left, right in zip(active, active[1:])), default=0)
    return f"{active[0][0]-a} / {gap} / {b-active[-1][1]}"


def levels(samples):
    """Match the seven-bar mark to the dry dialogue at 30 fps."""
    if len(samples) != 1185 * 3200:
        raise ValueError("Expected 39.5 seconds of stereo audio from 7.0 s to 46.5 s")
    for i in range(0, len(samples), 3200):
        rms = math.sqrt(sum(x*x for x in samples[i:i+3200])/3200)
        db = 20 * math.log10(max(1, rms) / 32768)
        yield round(255 * min(1, max(0, (db+46)/31)))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("vtt", type=Path)
    parser.add_argument("dry", type=Path)
    parser.add_argument("--previous", type=Path, help="Optional dry bus on the same cue timeline")
    parser.add_argument("--offset", type=float, default=7, help="First second on film clock")
    parser.add_argument("--db", type=float, default=-42, help="RMS activity threshold, dBFS")
    parser.add_argument("--levels", action="store_true", help="Print the approved 30 fps envelope as JSON")
    args = parser.parse_args()
    offset = round(args.offset * 1000)
    floor = 32768**2 * 10**(args.db / 10)
    current = read_bus(args.dry)
    previous = read_bus(args.previous) if args.previous else None
    if previous is not None and len(current) != len(previous):
        raise ValueError("Compare buses with identical start and length")
    cues = list(read_cues(args.vtt))
    if cues[0][1] < offset or (cues[-1][2] - offset) * 96 > len(current):
        raise ValueError("Cues extend outside the supplied dry bus. Check --offset.")
    peak = max(map(abs, current))
    if peak == 0:
        raise ValueError("Silent dry bus")
    if args.levels:
        if offset != 7000:
            raise ValueError("The waveform starts at frame 210")
        print(json.dumps(list(levels(current)), separators=(",", ":")))
        return
    print(f"# {args.vtt.stem} · {len(cues)} cues · {20*math.log10(peak/32768):.1f} dBFS peak\n")
    print(f"Lead / longest internal gap / tail in ms at {args.db:g} dBFS, {WINDOW} ms windows.")
    print("Listen across cue boundaries. Confirm the words and the speaker by ear.\n")
    print("|Cue|Seconds|Speaker|Script|Previous|Current|Decision and reason|")
    print("|---|---|---|---|---|---|---|")
    for number, start, end, speaker, script in cues:
        a, b = start-offset, end-offset
        old = active_span(previous, a, b, floor) if previous is not None else "—"
        now = active_span(current, a, b, floor)
        text = script.replace("|", r"\|")
        print(f"|{number}|{start/1000:g}–{end/1000:g}|{speaker}|{text}|{old}|{now}| |")


if __name__ == "__main__":
    main()
