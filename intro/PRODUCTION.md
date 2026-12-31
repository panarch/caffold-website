# Producing the Caffold introduction

All commands start at the repository root. Work in a separate production
directory when making a new cut. Capturing replaces local stills, packing
replaces board data and building updates the shared preview. An export
directory belongs to one set of picture and music inputs.

## Production inputs

Use the [macOS development setup](../README.md#development). Prepare
the shared fonts and the introduction's [`commits.intro` revision](../caffold.lock.json).

```sh
node fonts/prepare.mjs
node tools/product.mjs intro
```

If you already have the packed boards and all captured screens, you can
rebuild the preview with just the fonts and Node.js. Capture, packing,
browser review and encoding also use tools from the product checkout.
These include Playwright and Sharp in `frontend/node_modules/`.

| Input | Location and purpose |
| --- | --- |
| Board | [scene.json](fixtures/scene.json) contains 168 fictional issues, 93 Tasks, 17 boxes, eight lists, 203 connections and 56 schedules. [board.mjs](fixtures/board.mjs) selects and arranges the visible group in memory. |
| Product UI | The [locked Caffold revision](../caffold.lock.json) in `.cache/caffold/<commit>/`, including `target/debug/caffold`, the frontend, test helpers and `caffold/tests/fixtures/fake-codex`. |
| Artwork | The [Caffold mark](fixtures/caffold.png) comes from the product's `frontend/assets/icons/caffold.png`. [homepage.ts](film-locales/homepage.ts) draws the sample page, poster and layout choices. The capture script creates the design PDF locally. |
| Typography | [Shared typefaces](../fonts/README.md) supply Geist Sans, Pretendard and language-specific Noto Sans. The captured app retains its own UI and code faces with a local regional fallback. |
| Languages | [Site locale order](../site/src/locales.ts), [dialogue and documents](film-locales/story.txt), [board vocabulary](film-locales/board.txt) and [player and titles](film-locales/player.txt). |
| Timing | [cues.mjs](film-locales/cues.mjs) defines 15 chapters and 87 detailed cues. [cues.csv](film-locales/cues.csv) and [the score input](music/flow/source.csv) describe the same edit. |
| Sound | [Flow](music/flow/README.md) generates a shared WAV with music, gestures and a single alert. |

## Capture the picture

[capture.mjs](film-locales/capture.mjs) launches a loopback server with
temporary home, data, project and worktree directories. The product's
browser registration helper pairs once with that temporary server. The
isolated browser contexts share its session in memory. Playwright opens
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
node intro/film-locales/batch.mjs all
node intro/film-locales/pack.mjs all
FILM_THEME=dark node intro/film-locales/batch.mjs all
FILM_THEME=dark node intro/film-locales/pack.mjs all
node intro/film-locales/build.mjs
```

Light captures live in `intro/.captures/film-locales/{locale}/`. Dark
captures use `dark/{locale}/` inside the same directory. Each group saves
PNGs and a JSON record with the product commit, build ID, browser version
and viewport measurements. The seven board groups feed [pack.mjs](film-locales/pack.mjs).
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
connections. The film uses 115 issues, six lists, 16 boxes and 68 edges.
Keep the first 14 edges in weekly check order for the opening animation.
Agent checks contains seven CLI cards in one column. Keep the
middle check aligned with the weekly request and report. Crop the queued cards at
their measured positions and use the expanded layout for the animation.
The publication path still runs from issue 1071 to 1072.

The [workspace fixture](film-locales/fixture.mjs) adapts the original
graph in memory. Caffold, Orchard OSS and Personal have ten Bots in
total. Only the six Caffold Bots can own the 14 assigned issues on this
board. The Bot row identifies the owner. The Task row below it shows
the work in progress. Capture and measure the two rows separately.
Keep the weekly run on Monday and identify later checks by schedule ID
so removing the launch check leaves the next morning's time intact.

When changing the cast, update the [roster](film-locales/strings.mjs)
and [translated names](film-locales/player.txt). Recapture both themes,
including the board, conversations and Notes. The Task navigator takes
its titles from the board's linked Tasks. After renaming a Task, refresh
the board and the `exchange`, `worktrees` and `finale` groups so the
desktop and tablet agree. The issue entry frame in `exchange` determines
the camera position over card 1044. Check that the same Task opens from
this card and follows the mobile decision on 1057.

Film studio contains the shot list and two child boxes. Localization
contains the joined translation and QA lists beside Type & direction.
Keep both joined lists under the same parent. Reserve every row of a
list when placing independent cards. The download link check belongs in
Delivery, directly below the signed builds. Caffold routes connections
between groups and packs the parallel Preflight and Post-production
rows. Leave the cards in those rows unconnected to one another.

## Edit a scene

Use the [scene guide](SCENES.md) to find the relevant frames. The
[board](film-locales/board.ts), [devices](film-locales/device.ts),
[UI](film-locales/ui.ts) and [timeline](film-locales/timeline.ts) draw
each image at an absolute frame number. The board shares one coordinate
system between visits. Spinner centers, text bounds and control targets
come from capture measurements. The renderer clips highlights to the
glass, places the status area above the app and keeps the app's bottom padding.

For a title or camera edit, run `node intro/film-locales/build.mjs` to
reuse the captures. If a font changes, recapture screens and artwork
that use it, then check line breaks and control positions.

Before combining new shots with existing ones, compare the `build` field
in their capture records. All 24 editions must share one product build ID.
Its timestamp can change even when you rebuild the same commit. If the
IDs differ, [capture and pack the full set](#capture-the-picture).

With the same build, you can refresh individual groups. For example,
to update the Arabic documents and conversations in both themes, run

```sh
node intro/film-locales/batch.mjs ar notes exchange finale
FILM_THEME=dark node intro/film-locales/batch.mjs ar notes exchange finale
node intro/film-locales/build.mjs
```

For board changes, recapture the affected board groups and pack them
again. The batch command accepts a comma-separated list of locales.
The pack command accepts separate locale arguments. Both accept `all`.
The build checks viewport sizes, matching light and dark layouts,
the **E** hint for `hero.pdf` and the sent line's width on both devices.

### Language and appearance

- Each translation row has 12 pipe-separated cells in site order,
  `en ko ja es zh-Hans zh-Hant pt fr de it ru ar`. The first cell is the
  English lookup key. A slash in display copy marks a deliberate line
  break. [strings.mjs](film-locales/strings.mjs) checks rows and assigns
  one emoji per bot. Product time labels, code and filenames stay intact.
- [fixture.mjs](film-locales/fixture.mjs) supplies localized board and
  example copy. Capture the actual product in each theme. Match the
  surfaces in [mode.mjs](film-locales/mode.mjs) to the captured app,
  header, raised cards and list dividers. The sample site and PDF
  follow the theme. The English light layout uses
  a larger headline and body in the two proposals and the PDF label
  “Design brief”.
- Author one LTR board in [board.mjs](fixtures/board.mjs). For RTL,
  [fixture.mjs](film-locales/fixture.mjs) requests a reflected copy at
  each stage. Independent issues and lists swap columns across the
  occupied grid. Each list join moves to its new right-hand neighbor.
  The product fits boxes around their members and routes the original
  connections. Issue IDs, row order, schedules and timing stay the same.
- Capture the board groups **and** `exchange` after a layout change.
  The latter includes the live board under the issue dialog. Check that
  the highlighted card holds its position at frame 744. Arabic checks
  flow right to left and the two review cards move left into Shipped.
  Keep text, code, the wordmark and playback controls upright. The
  opening title, camera offsets and handoff arrow follow reading direction.
- The end card uses the visible bounds of the 500 × 500 product icon.
  If the artwork changes, measure the alpha bounds again before editing
  `signature()` in the timeline.

### Timing and sound

Keep frame indices zero-based and end frames exclusive. When the edit
changes, update the timeline and the cue definitions together. To write
the picture cue sheet and compare it with the score input, run

```sh
node intro/film-locales/cues.mjs
cmp intro/film-locales/cues.csv intro/music/flow/source.csv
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
run `node intro/film-locales/check-music.mjs`. To select another mix, run
`node intro/film-locales/music.mjs /path/to/master.wav`. An optional second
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
  node intro/film-locales/review.mjs "$width"
  FILM_THEME=dark node intro/film-locales/review.mjs "$width"
done
node intro/film-locales/full.mjs 1440 'http://127.0.0.1:41783/film-locales/?lang=ko'
node intro/film-locales/full.mjs 390 'http://127.0.0.1:41783/film-locales/?lang=ar&theme=dark'
```

The 390-pixel viewport emulates touch. Browser timing does not measure
speaker latency. Recheck hint placement after a product update. The
application can reassign peripheral shortcuts even when **E** stays on
`hero.pdf`. Review translated text with native speakers before relying on
an automated layout check for wording.

## Encode and verify the MP4s

Encoding uses macOS and Xcode Command Line Tools. The playback checks
use Google Chrome. Keep the preview and master unchanged during export.

[batch.mjs](film-locales/mp4/batch.mjs) records SHA-256 hashes for the
player HTML, WAV and 24 JSON packs in
`intro/.captures/film-locales/export-mp4/source.json`. To resume an
interrupted export, rerun the batch with the same inputs. It checks
existing files and encodes missing ones. If it reports `Inputs changed`,
keep the movies with their records and start a new export in a separate
workspace. Even changes to player whitespace or embedded font slices
can change the hashes.

With the preview served locally, run

```sh
set -e
(
  cd intro/film-locales/mp4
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
  and `mp4.html` under `intro/preview/film-locales/`.
- [check-player.mjs](film-locales/mp4/check-player.mjs) checks playback,
  theme and language switches, preserved position and mute state, and
  the downloaded file at both review widths.
