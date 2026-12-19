# Flow · Caffold introduction

[Listen to Flow](flow.m4a) · [Creative brief](CONCEPT.md) · [Cue sheet](source.csv)

*Flow* is the complete soundtrack for the 117-second multilingual cut.
The mix includes the music, interface sounds, transitions and phone alert.
Use the stereo WAV once, starting at video frame 0 at unity gain and normal
speed. Adding the individual effects again will double them.

## Listen

Paths below are relative to `music/flow/`. The listening copy ships with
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

The renderer uses Node.js built-ins and two local modules,
`../lib/studio.mjs` and `../lib/meter.mjs`. The reference render
used Node.js 26.13.0. Synthesis needs no downloaded samples, package
installation, video player or network connection.

Run from the repository root. The renderer replaces the generated WAVs
and CSVs in `renders/`. It leaves the listening copy untouched.

```sh
cd music/flow
node render.mjs
node verify.mjs
```

The reference WAV has SHA-256
`ecaf65e872143329b9dbb22ecefd62405812a5b92e7318adacf5c6f04a513b4e`.
Matching this digest confirms that the complete WAV is byte-for-byte
identical to the master used for the multilingual review.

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

`verify.mjs` checks the SHA-256 digests of the listening copy, master,
notification stem and event list against the reviewed version. It needs
only this score and the shared library. The optional `--aac` flag also
measures the decoded file in `.cache/decoded.wav`.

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

### Reference measurements

| Signal | Integrated loudness | Dual mono | Estimated 4× peak | Clipped frames |
| --- | ---: | ---: | ---: | ---: |
| PCM master | −28.95 LUFS | −29.06 LUFS | −11.06 dBFS | 0 |
| Decoded listening copy | −28.95 LUFS | −29.06 LUFS | −11.06 dBFS | 0 |

For each of 47 captions, selections, row entries, key presses and landings,
the verifier compares the energy of the action stem with the combined
backing over the first 200 ms. The action stem led in 47 of 47 windows,
up from 7 of 47 recorded during review of the preceding mix. This measures the balance of the
stems. Audibility still depends on the listener and playback device.

The original listening review covered the full decoded AAC at 24 kHz
in stereo, plus 15–27 s and 72–84 s in band-limited mono. When reviewing
a new render, listen with the picture as well. Check that the work stays
easy to follow during the opening, that the alert has room to ring, and
that the closing chord leaves time to read the logo.
