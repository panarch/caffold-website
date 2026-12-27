# Flow · Caffold introduction

[Listen to Flow](flow.m4a) · [Creative brief](CONCEPT.md) · [Cue sheet](source.csv)

*Flow* is the complete soundtrack for the 117-second multilingual cut.
The mix includes the music, interface sounds, transitions and phone alert.
Use the stereo WAV once, starting at video frame 0 at unity gain and normal
speed. Adding the individual effects again will double them.

The renderer applies +9 dB to the stereo sum before 16-bit conversion.
The five stems retain their original levels. Apply the gain once when
rebuilding the mix from those stems. The WAV and M4A already include it.

## Listen

Paths below are relative to `intro/music/flow/`. The listening copy ships with
the score. Generated files in `renders/` and `.cache/` stay local.

| File | Use |
| --- | --- |
| `flow.m4a` | Listening copy, stereo AAC at a target of 256 kb/s |
| `renders/flow.wav` | Master for picture sync, 48 kHz stereo, 16-bit PCM |
| `renders/events.csv` | 66 timed gestures, including the notification |
| `renders/motion.csv` | Pulse positions in frames and samples, with relative weights |

For a short listening pass, start at 4 seconds for the opening rows, 17
seconds for the return to the board, 63 seconds for the move to *Shipped*
and the pause, or 99 seconds for the pullback and logo.

## Render the master

Use the [repository's Node.js version](../../../README.md#development).
The renderer runs offline with Node.js built-ins and the local
[synthesis](../lib/studio.mjs) and [metering](../lib/meter.mjs) modules.

Run from the repository root. The renderer replaces the generated WAVs
and CSVs in `renders/`. It leaves the listening copy untouched.

```sh
cd intro/music/flow
node render.mjs
node verify.mjs
```

### Check the listening copy on macOS

Continue in the same directory. Decode the included M4A with `afconvert`
to measure the AAC alongside the PCM master.

```sh
mkdir -p .cache
afconvert -f WAVE -d LEI16 flow.m4a .cache/decoded.wav
node verify.mjs --aac
```

To audition a new encode, write it to the cache so the listening copy stays
intact. Fresh encodes can yield slightly different decoded samples.

```sh
afconvert -f m4af -d aac -b 256000 -q 127 renders/flow.wav .cache/flow.m4a
```

## Read the score

The picture runs at 30 fps over frames `[0, 3510)`. Each frame spans
1,600 samples per channel. The end frame of each cue is exclusive.
The 128 BPM pulse advances by 11,250 samples per eighth note, so its
positions can fall between video frames. Use the sample column in
`motion.csv` for exact timing.

| Source | Responsibility | Output |
| --- | --- | --- |
| `source.csv`, `cues.mjs` | Frozen edit cues and the frame positions of individual gestures | Event list in `events.csv` |
| `motion.mjs` | Chord voicings, pulse weights and gaps for reading or interaction | `bed.wav`, `motion.wav` |
| `sound.mjs` | Text, selections, motion, landings, room reflections and the two-note call | `actions.wav`, `alert.wav` |
| `transitions.mjs` | Chords that widen or narrow across a change of view | `transitions.wav` |
| `render.mjs` | Gains, silence, re-entry, closing fade and PCM export | Full mix and five stems |

Some gestures follow named cues, while others use explicit frame numbers.
The score also contains transition times in seconds. If the film is recut,
check those positions against the new edit before replacing the cue sheet.

## Verify the result

[verify.mjs](verify.mjs) pins the SHA-256 digests of the listening copy,
master, notification stem and event list. It checks these files before
measuring the mix. Use `--aac` to include the decoded listening copy in
`.cache/decoded.wav`.

The verifier checks the duration, pulse grid, selected cue onsets,
transition signals, stem sum, silence, peak headroom and mono fold-down.
A successful run ends with `verified 66 gestures 5616000 frames/channel`.

| Picture cue | Frame | Expected result in the master |
| --- | ---: | --- |
| First seven rows | 151–193 | Seven entries spaced seven frames apart, with the pulse resting |
| Pause at 68.00 s | 2040 | Digital silence up to frame 2091, exclusive |
| Phone at 69.70 s | 2091 | One two-note alert, isolated from the other stems |
| Conversation at 71.00 s | 2130 | Selection sound and a new pulse grid at the original tempo |
| Pullback at 102.87 s | 3086 | Widening transition over the return to the full board |
| Logo at 113.40 s | 3402 | Final chord decays to silence by frame 3509 |

### Check the mix

For each measured file, the verifier requires integrated loudness within
0.1 LU of −19.96 LUFS, zero clipped frames, an
estimated 4× peak below −1 dBFS and less than 1.5 LU difference between
stereo and dual-mono loudness. It also checks 47 action cues in the
stems. For the first 200 ms of each cue, the action must carry more
energy than the combined backing.

Listen with the picture in stereo and mono. Check that the opening rows
are easy to follow, the alert has room to ring and the closing chord
leaves time to read the logo.
