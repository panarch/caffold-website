# Caffold Website

[Visit caffold.dev](https://caffold.dev/) · [Listen to Flow](music/flow/flow.m4a) · [Explore the Caffold app](https://github.com/panarch/caffold)

This repository contains the Caffold website, its introduction film and
the original score, *Flow*. The film follows a project from seven scheduled
checks to a decision only a person can make. Play it from the board on the
homepage, or follow the same project through the site's examples.

## Explore the projects

| Project | What you can do here |
| --- | --- |
| [Website](site/README.md) | Run the site, edit a guide or compare product screenshots across 12 languages and two themes. |
| [Video](video/README.md) | Read the [15-scene guide](video/SCENES.md), explore the fictional board or reproduce a cut. |
| [Music](music/README.md) | Hear the [listening copy](music/flow/flow.m4a), read the [creative brief](music/flow/CONCEPT.md) or render the stereo master. |

## From the edit to the homepage

At 69.7 seconds, a phone interrupts the silence. The film sets the timing
at frame 2,091. The score places the sound there once, and every language
edition uses that same mix.

1. **Time the picture.** The video team keeps the [timeline](video/film-locales/timeline.ts)
   and [cue definitions](video/film-locales/cues.mjs) in sync. The definitions
   generate the [picture cue sheet](video/film-locales/cues.csv).
2. **Score the edit.** The composer works from an [agreed copy of the cues](music/flow/source.csv).
   The [score](music/flow/README.md) renders music, interface sounds and the
   alert into one WAV. A recut also calls for reviewing gestures placed
   at specific frames or times.
3. **Finish the film.** The [video build](video/PRODUCTION.md#timing-and-sound)
   takes the WAV from frame zero and exports 24 MP4s with audio, one per
   language and theme. The edit lasts 117 seconds at 30 fps.
4. **Connect playback.** After the files are published to the CDN, the
   [site's video table](site/src/media.ts) maps each language and theme to
   a filename. The browser requests one edition when the visitor presses play.

The site also supplies the [language list](site/src/locales.ts) used by
the video tools. The production sequence above describes how a new cut
comes together. You can work on one project without rebuilding all three.

## Development

For local production on Apple silicon, use Node.js 26.13.0, npm, Git,
tar, rustup and Xcode Command Line Tools. The product checkout specifies
its Rust toolchain. The first run needs network access and several GB
of free space for the debug build. Run these commands from the repository
root to capture a sample.

```sh
node fonts/prepare.mjs
node tools/product.mjs
(cd site && npm ci && npx playwright install chromium webkit)
node site/tools/capture.mjs --sample --locale=ko
```

Open `site/review/fonts/ko/board-review.webp` and `pm-issue.webp` in that
directory. This small check runs the real product with fictional data.
It leaves all regular captures and film exports in place. See the
[font guide](fonts/README.md) for language comparisons and cache details.

- **Website** — Follow [local setup](site/README.md#local-setup). A fresh
  checkout needs a [full capture](site/CAPTURES.md#first-capture). With
  existing captures, only the fonts and site dependencies are needed.
- **Video** — Check the [production inputs](video/PRODUCTION.md#production-inputs)
  before recording. Captures, previews, exported movies and their manifest
  stay local.
- **Music** — [Render Flow](music/flow/README.md#render-the-master) with
  Node.js and the included score. The M4A is for listening. Video production
  uses the generated WAV.

When the edit changes, compare the two cue sheets before handing off the mix.

```sh
cmp video/film-locales/cues.csv music/flow/source.csv
```

If they differ, review the changed timings with the composer before updating
the score's copy. The site build and the film exporter do not publish files.

### Product revision and release readiness

[caffold.lock.json](caffold.lock.json) records two independent decisions.

- `commit` is the full Git SHA used for development and new captures.
  Choose a released revision or a specific commit ahead of a release.
  [Product setup](tools/product.mjs) fetches that revision into
  `.cache/caffold/<commit>/`, installs its locked frontend dependencies
  and Chromium, then builds the debug server with Cargo. A new SHA gets
  its own directory. Keep these checkouts clean. Make product changes
  upstream and update the pin here.
- `readyFor` is a manual statement about the website. Keep it `null`
  until review is complete. Set it to the exact target release string
  (for example, `"v0.37.0"`) when approved. Clear it when reopening that
  work. The release check only needs to compare this field with the
  intended version. Setup never sets it or requires a matching Git tag.

The [font lock](fonts/fonts.lock.json) pins typefaces independently of
the product commit. Updating either lock affects future builds and captures.
The site selects published films through its [playback mapping](site/src/media.ts).

## Credits and licenses

See the [site credits](site/README.md#credits-and-licenses) for Caffold
code, brand assets and dependencies. The site and film share
[font sources and licenses](fonts/README.md).
The [film brief](video/CONCEPT.md) and [score brief](music/flow/CONCEPT.md)
document the creative decisions behind the introduction.
