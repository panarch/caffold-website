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

Choose the guide for the work you plan to do. Commands in this section run
from the repository root.

- **Website** — Start with [local setup](site/README.md#local-setup). A fresh
  checkout needs a separate Caffold build to capture the product screens.
  Once the captures are available, site development uses the files in `site/`.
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

## Credits and licenses

See the [site credits](site/README.md#credits-and-licenses) for Caffold
code, brand assets, fonts and dependencies. The film uses
[Geist Sans](video/film-locales/fonts/GeistSans-OFL.txt) and
[Pretendard](video/film-locales/fonts/Pretendard-OFL.txt).
The [film brief](video/CONCEPT.md) and [score brief](music/flow/CONCEPT.md)
document the creative decisions behind the introduction.
