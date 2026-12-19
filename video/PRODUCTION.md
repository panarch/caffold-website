# Producing the Caffold introduction

All commands start at the repository root. Work in a separate production
directory when making a new cut. Capturing replaces local stills, packing
replaces board data and building updates the shared preview. An export
directory belongs to one set of picture and music inputs.

## Production inputs

| Input | Location and purpose |
| --- | --- |
| Board | [scene.json](fixtures/scene.json) contains 168 fictional issues, 93 Tasks, 17 boxes, eight lists, 203 connections and 56 schedules. [board.mjs](fixtures/board.mjs) selects and arranges the visible group in memory. |
| Product UI | A separate Caffold checkout at `../codger-worktrees/release-notes-v0.36.0/`, including `target/debug/caffold`, its frontend build, test helpers and `caffold/tests/fixtures/fake-codex`. |
| Artwork | The [Caffold mark](fixtures/caffold.png) comes from the product's `frontend/assets/icons/caffold.png`. [homepage.ts](film-locales/homepage.ts) draws the sample page, poster and layout choices. The capture script creates the design PDF locally. |
| Typography | [Geist Sans](film-locales/fonts/GeistSans-OFL.txt) for display type and the wordmark. [Pretendard Variable](film-locales/fonts/Pretendard-OFL.txt) for Korean display text. Product text comes from the captured application. |
| Languages | [Site locale order](../site/src/locales.ts), [dialogue and documents](film-locales/story.txt), [board vocabulary](film-locales/board.txt) and [player and titles](film-locales/player.txt). |
| Timing | [cues.mjs](film-locales/cues.mjs) defines 15 chapters and 87 detailed cues. [cues.csv](film-locales/cues.csv) and [the score input](../music/flow/source.csv) describe the same edit. |
| Sound | [Flow](../music/flow/README.md) generates a shared WAV with music, gestures and a single alert. |

The capture baseline is Caffold
[`62b95bd1`](https://github.com/panarch/caffold/commit/62b95bd1ecfb71bf020ab04853f49e9c48677882).
The product checkout contained uncommitted changes. That commit identifies
the source baseline but cannot guarantee identical pixels. The production
machine used Node.js 26.13.0, Playwright with Chromium 149.0.7827.55,
Sharp and macOS on Apple silicon. Playwright, its test package and Sharp
resolve from the product's `frontend/node_modules/`. The MP4 tools also use
Xcode command line tools and Google Chrome.

The picture can be rebuilt from the prepared captures without a running
Caffold service. A new capture needs the product environment described
above. A clean checkout through publication has not been tested end to end.

### Reference checks

Repacking the prepared captures and rebuilding produced the exact player
HTML and 24 language and theme packs recorded by the MP4 exporter. The
24 movies total 968,507,337 bytes. The manifest lists the size and
SHA-256 of each file.

A separate English light capture reproduced the board data exactly. In
the last comparison, 57 of 59 application images matched pixel for pixel.
The send control and the definition menu differed by at most two levels
per RGB channel on a scale of 0–255. Keep the distinction between rebuilding
from approved captures and taking new screenshots when reviewing a change.

## Capture the picture

[capture.mjs](film-locales/capture.mjs) launches a loopback server with
temporary home, data, project and worktree directories. Playwright opens
the product with a fixed clock, isolated theme and language, and mocked
workspace responses. The application draws the UI and handles its normal
interactions. The project, model catalog, changes, agent activity and
definition response are fixtures. The film stages the alert, schedule
timing, camera, device frames, moving cards and text transitions.
No live messages, model requests, schedules or deployments are needed.

To capture every language in both themes, use the following sequence.
The default capture concurrency is two workers. Set `JOBS=1` for a serial run.

```sh
set -e
node video/film-locales/batch.mjs all
node video/film-locales/pack.mjs all
FILM_THEME=dark node video/film-locales/batch.mjs all
FILM_THEME=dark node video/film-locales/pack.mjs all
node video/film-locales/build.mjs
```

Light captures live in `video/.captures/film-locales/{locale}/`. Dark
captures use `dark/{locale}/` inside the same directory. Each group saves
PNGs and JSON with viewport measurements, product build and browser
version. The seven board groups feed [pack.mjs](film-locales/pack.mjs).
The other six groups feed [build.mjs](film-locales/build.mjs) directly.

| Groups | What they provide |
| --- | --- |
| `overview west north center releaseArea` | Board sheets, card geometry, labels, list rows and the publication route |
| `fan follow` | Scheduled checks, measured SVG connections and follow-up schedule changes |
| `exchange` | Bot handoff, issue details and the linked Task |
| `worktrees notes keyboard` | Desktop changes, Notes tree and split view, Action Hints and PDF scroll positions |
| `finale code` | Phone and tablet conversation, Working Tree and definition navigation |

Desktop views use a 1280 × 720 CSS viewport at 1.5×. The resulting 1920 × 1080
screen fills the frame. The phone uses 390 × 782 and the tablet 1024 × 768,
both at 3×. Board groups use larger viewports at several scales. The
packer aligns them to the same first column and measures the native
connections. Keep the two ends of each connection on independent issues.

## Edit a scene

Use the [scene guide](SCENES.md) to find the relevant frames. The
[board](film-locales/board.ts), [devices](film-locales/device.ts),
[UI](film-locales/ui.ts) and [timeline](film-locales/timeline.ts) draw
each image at an absolute frame number. The board shares one coordinate
system between visits. Spinner centers, text bounds and control targets
come from capture measurements. The renderer clips highlights to the
glass and places status and gesture areas outside the app viewport.

For a title or camera edit, rebuild the preview from the existing
captures. For changes to product text, recapture the affected groups.
For example, to refresh only the Arabic documents and conversations
in both themes, run

```sh
node video/film-locales/batch.mjs ar notes exchange finale
FILM_THEME=dark node video/film-locales/batch.mjs ar notes exchange finale
node video/film-locales/build.mjs
```

For board changes, recapture the affected board groups and pack them
again. The batch command accepts a comma-separated list of locales.
The pack command accepts separate locale arguments. Both accept `all`.
The build always checks all 24 combinations. It rejects mixed product
builds, mismatched viewport sizes, mismatched light and dark layouts,
an incorrect hint for `hero.pdf` and a change in the sent line's width.

### Language and appearance

- Each translation row has 12 pipe-separated cells in site order,
  `en ko ja es zh-Hans zh-Hant pt fr de it ru ar`. The first cell is the
  English lookup key. A slash in display copy marks a deliberate line
  break. [strings.mjs](film-locales/strings.mjs) checks rows and assigns
  one emoji per bot. Product time labels, code and filenames stay intact.
- [fixture.mjs](film-locales/fixture.mjs) supplies localized board and
  example copy. Capture the actual product in each theme. The dark
  board uses `#202020` and the dark card surface uses `#1b1b1b`. The
  sample site and PDF follow the theme. The English light layout uses
  a larger headline and body in the two proposals and the PDF label
  “Design brief”.
- Arabic uses RTL application layout and title alignment. The bot names
  and handoff arrow reverse. Keep the board geography, code, wordmark
  and playback direction fixed. Check both edges of labels, the E badge
  and the line shared by the phone and tablet.
- The end card uses the visible bounds of the 500 × 500 product icon.
  If the artwork changes, measure the alpha bounds again before editing
  `signature()` in the timeline.

### Timing and sound

Keep frame indices zero-based and end frames exclusive. When the edit
changes, update the timeline and the cue definitions together. To write
the picture cue sheet and compare it with the score input, run

```sh
node video/film-locales/cues.mjs
cmp video/film-locales/cues.csv music/flow/source.csv
```

Resolve timing differences with the composer before exporting. Keep the
score input with its musical source. The picture build checks its own CSV.

Run the [master preparation commands](README.md#what-comes-with-the-repository)
to render and select Flow. The selector takes the complete 117-second
mix at frame 0 with no offset, speed or gain adjustment. PCM is stereo,
16-bit and 48 kHz, with 1,600 samples per channel per frame. That gives
5,616,000 samples per channel. Leave silence at 68 seconds, one alert at
69.7, re-entry at 71 and the string opening at frame 3086.

To test switching and restoration in a temporary directory after rendering,
run `node video/film-locales/check-music.mjs`. To select another mix, run
`node video/film-locales/music.mjs /path/to/master.wav`. An optional second
argument supplies the expected SHA-256. The selector validates the WAV,
writes a content-addressed copy and atomically replaces `music.json`.
Reload the preview to hear it. Existing MP4s keep their embedded audio.

## Review the preview

Start the [loopback server](README.md#watch-a-local-build) in another
terminal. Review tests cover language and theme changes, chapter jumps,
title placement, the sent line at frames 2282–2318 and playback state.
The full playback test measures the browser audio clock through the loop.

```sh
for width in 1440 390; do
  node video/film-locales/review.mjs "$width"
  FILM_THEME=dark node video/film-locales/review.mjs "$width"
done
node video/film-locales/full.mjs 1440 'http://127.0.0.1:41783/film-locales/?lang=ko'
node video/film-locales/full.mjs 390 'http://127.0.0.1:41783/film-locales/?lang=ar&theme=dark'
```

The 390-pixel viewport emulates touch. Browser timing does not measure
speaker latency. Recheck hint placement after a product update. The
application can reassign peripheral shortcuts even when **E** stays on
`hero.pdf`. Review translated text with native speakers before relying on
an automated layout check for wording.

## Encode and verify the MP4s

Use a dedicated workspace for each new export. Keep the preview and
master unchanged while encoding. [batch.mjs](film-locales/mp4/batch.mjs)
records the exact hashes of the HTML, WAV and 24 JSON packs in
`video/.captures/film-locales/export-mp4/source.json`. It checks existing
files and encodes missing ones. If those inputs change, use a fresh
export workspace. Preserve the previous files with their matching records.
The player digest includes comments and whitespace left by TypeScript
type removal. The builder preserves that layout and the English light
pack's key order so the reviewed export can be checked byte for byte.

With the preview served locally, run

```sh
set -e
(
  cd video/film-locales/mp4
  tmp=../../.captures/film-locales/export-mp4
  mkdir -p "$tmp"
  for tool in movie check decode; do
    clang -fobjc-arc -fblocks -O3 -Wno-deprecated-declarations \
      -framework Foundation -framework AVFoundation -framework CoreMedia \
      -framework CoreVideo -framework AudioToolbox "$tool.m" -o "$tmp/$tool"
  done
  JOBS=5 node batch.mjs
  sh decode.sh
  node check-web.mjs
  node catalog.mjs
  node check-player.mjs
)
```

The encoder renders all 3,510 frames in order, without player controls.
AVFoundation writes H.264 High at a 5 Mbps target with stereo AAC at a
192 kbps target. The movie index precedes the media payload for startup.

- [check.m](film-locales/mp4/check.m) checks stream timing, frame count,
  decoded sample count and audio alignment at six positions.
- [decode.m](film-locales/mp4/decode.m) decodes every frame and checks
  dimensions, time order and luminance range.
- [check-web.mjs](film-locales/mp4/check-web.mjs) checks downloaded bytes
  and Chrome playback. It compares 13 seeks per file with source images.
  The browser check can reuse successful records for the same URL and hash.
- [catalog.mjs](film-locales/mp4/catalog.mjs) checks the recorded results,
  input hashes and 24 unique file hashes. It produces `mp4.json`, `mp4.csv`
  and `mp4.html` under `video/preview/film-locales/`.
- [check-player.mjs](film-locales/mp4/check-player.mjs) checks playback,
  theme and language switches, preserved position and mute state, and
  the downloaded file at both review widths.
