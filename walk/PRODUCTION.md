# Producing The Third Star

The deliverable is one 49-second film in twelve languages. All editions
use the same 1,470 frames at 30 fps, encoded at 1920 × 1080 with H.264
video and 48 kHz stereo AAC. Each edition has a matching WebVTT file.

## Prepare the workstation

Run commands at the website repository root. The reference workstation
uses Apple silicon, Node.js 26.13.0, npm, Git, tar, Rust via rustup, Xcode
Command Line Tools, Python 3.12 with NumPy 2.5.4, and FFmpeg 7.1 with
libx264 and AAC. Install Google Chrome for the optional player check.
The packaged Chromium from the locked product handles capture and rendering.

```sh
node fonts/prepare.mjs
node tools/product.mjs walk
```

These shared setup commands download the pinned fonts and product dependencies
and build Caffold. See the [font lock](../fonts/fonts.lock.json), the
[`commits.walk` pin](../caffold.lock.json), and the [workspace setup](../README.md#development).
Once provisioned, the film build uses local files and loopback connections.
Keep several GB free for the checkout, decoded PNG frames and video copies.

```sh
node walk/tools/build.mjs --smoke
node walk/tools/build.mjs
node walk/tools/check-player.mjs
```

The first command is optional. It captures all locales and draws 36 review
frames per locale without encoding. The full command repeats preparation,
renders the twelve movies and verifies them before copying them to
`walk/preview/`. The last command serves that folder temporarily on a private
loopback port and checks the player in Chrome at 1440 and 390 CSS pixels.

Set `FFMPEG` or `PYTHON` to an executable path if the defaults `ffmpeg` and
`python3` are unavailable. Set `JOBS=1` on a memory-constrained machine.
The default is three workers. Run one build at a time in this checkout.

## What belongs in source control

| Input | Purpose |
| --- | --- |
| [Five motion takes](assets/footage/) | Approved Kling footage. The two desk takes contribute a masked foreground. The lane, crossing, and profile use full frames. Ignore embedded sound. |
| [Five plates](assets/plates/) | ImageGen stills of the desk, phone, empty studio, river, and return. Their 1672 × 941 coordinates anchor the glass and reflections. |
| [Twelve final mixes](assets/audio/) | One PCM16 WAV per locale, with dialogue, ambience, music, and effects already mixed. Each channel contains 2,352,000 samples. Start at frame zero with unity gain and speed. |
| [Asset manifest](assets/manifest.json) | Source categories, file lengths in bytes, and SHA-256 digests for all 22 masters. |
| [Edit](composition/edit.json) and [composition](composition/) | Frame boundaries, source trims, rate changes, camera paths, game animation, screen projection, and caption design. |
| [Fixtures](fixtures/) and [localized content](locales/) | Fictional workspace, bot messages, board states, speaker text, cue times, and the level of the dialogue at each frame. |
| [Player](player/index.html) and [tools](tools/) | Review controls, preparation, rendering, and verification. |

Keep the approved master files intact. Repeating a generation prompt can
produce a different performance, camera move, or reflection. Reproduction
starts at the files in the manifest. Keep private voice takes, continuation
files, generation receipts, and service credentials outside the source tree.
The public distribution of source assets is a separate review decision.

Git ignores `walk/.captures/` and `walk/preview/`. Both can be regenerated.
Save approved deliveries separately before rebuilding. The player and the
build never publish to a CDN or edit the website.

## How a frame is made

1. [Capture](fixtures/capture.mjs) checks the product revision, builds a
   temporary home and data directory, and runs Caffold on loopback with the
   product's fake test agent. Browser routes serve a fictional Night Lake
   workspace, notes, schedules, and call events. The microphone is simulated.
   Each language yields 16 WebP screens and a `take.json` with geometry and
   build identity. The empty list surface is a compositing aid.
2. [Preparation](tools/prepare.mjs) checks the 22 master digests, gets the
   local fonts, and extracts the 24 fps takes in source order. It projects
   the screen inserts with [measured corners](composition/optics.mjs).
   The 900 × 737 chat, 1424 × 770 board and 370 × 722 call use 2× captures.
   The phone press uses the measured button rectangle for each language.
3. [Picture](composition/picture.js) selects a source frame by adding
   `round((filmFrame - start) × 24 × speed / 30)` to `first`. Frame ranges
   are half-open. The return uses `back.mp4`. The profile ends at frame 948.
   The [timeline](composition/timeline.js) subtracts three seconds for the
   board animation and four seconds for the river, lake, and return. The
   [scene guide](SCENES.md) gives global times.
4. [Board motion](composition/board.js) uses six snapshots and measured
   card rectangles. The capture hides spinner glyphs so the renderer can
   draw them at the recorded anchors throughout the move. The QA row
   follows the height difference between the fixed and requested states.
5. [Dialogue](composition/dialogue.js) uses a shared list of 20 caption
   slots. Seven cues belong to the PM. English uses `englishMs` and the
   other editions use `defaultMs` in [timing.json](locales/timing.json).
   [Levels](locales/levels.json) start at frame 210 and contain 1,185
   samples per locale from the isolated dialogue. Arabic text runs RTL.
6. [Rendering](tools/render.mjs) loads the canvas layers in a fresh browser
   page per language and supplies frames to FFmpeg in order. It encodes
   the matching WAV directly. No previous movie, caption export, or
   generated screen is an input to a clean build.

## Update one part

**Product design.** Update only `commits.walk` for a new capture. Prepare the
corresponding build, then run the full command. Check the call button, the
moving list item, the incoming QA card, and the dusk report. The reference
used `d1ce4dadb33c87f76bea2f4e56e800a83eb7eb8b`. A later pin may change
geometry. Inspect the measurements before changing any layout guards.

**Dialogue or music.** See [Voice review](VOICE-REVIEW.md). Keep each
locale's speaker text and timing in sync with its master. Music-only changes
can leave the dialogue levels untouched if the dry voice timing stays fixed.
Update the changed file's byte count and SHA-256 in the manifest after
approval. A remix requires the private production sources.

**An isolated check.** With the other eleven captures already prepared for
the same product, these commands repeat the Korean capture and inspect the
Korean and Arabic composites.

```sh
node walk/fixtures/capture.mjs ko
node walk/tools/prepare.mjs
node walk/tools/render.mjs --smoke ko ar
```

Use the full build for a delivery. Inspect `walk/.captures/render/` for
stills and `walk/.captures/encoded/` for encoded movies.
[Verification](tools/verify.py) checks a complete decode, every presentation
timestamp, 14 picture samples and 20 audio windows in each movie. It rejects
audio offsets over one sample or correlation at or below 0.94. It also checks
caption text and speaker counts, fast start, file hashes, and the product pin.
The preview contains `index.html`, `mp4.json`, twelve MP4s and twelve VTTs.

To require exact equality with a known delivery on the same workstation,
run `python3 walk/tools/verify.py --compare /path/to/approved-export`.
This optional check compares MP4 and VTT bytes. Different fonts, browser
versions, system emoji, and codecs can affect exact hashes across machines.
The player check covers controls and seeking. Use the [scene guide](SCENES.md)
for visual review and listen to any changed audio in context.

## Package an approved version

After final approval, run this command from the repository root with an
unused version number. For example, to prepare version 3, run

```sh
node walk/tools/handoff.mjs v3
```

The [handoff tool](tools/handoff.mjs) reads the reviewed `walk/preview/`
without rebuilding it. It checks the twelve locales, product revision and
mix hashes against the current project. It verifies the copied movies'
sizes and the SHA-256 hashes of all movies and subtitles against `mp4.json`.
Only then does it make the delivery available at `.caffold/exports/walk/v3/`.
An existing version stays untouched and the command fails.

Give the PM the absolute path to the printed `mp4.json`. Its directory
contains exactly that manifest, twelve MP4s and twelve WebVTT files.
The player stays in the preview folder. This local step sends no messages
and uploads nothing.
