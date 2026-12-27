# Caffold Website

[Visit caffold.dev](https://caffold.dev/) · [Explore the Caffold app](https://github.com/panarch/caffold)

This repository contains the website, two short films and the original
score for the homepage introduction. Each project has its own build and
review instructions.

## Explore the projects

### [Website](site/README.md)

The site lets visitors explore a fictional Caffold project through guides,
use cases and product screenshots in 12 languages and two themes. It
selects the [published films](site/src/media.ts) when a visitor presses play.

[Run the site](site/README.md#local-setup) · [Capture product screens](site/CAPTURES.md#first-capture) · [Verify a build](site/README.md#verification)

### [Video](video/README.md)

The 117-second homepage introduction follows a project from seven scheduled
checks to a decision that needs a person. A shared timeline moves the camera
across the board in all 24 editions, one for each language and theme.

[Creative brief](video/CONCEPT.md) · [Scene guide](video/SCENES.md) · [Produce the introduction](video/PRODUCTION.md)

### [Walk](walk/README.md)

In *The Third Star*, a game developer starts a conversation with a PM bot
at their desk and continues it through Voice Chat on a walk. All 12 editions
share the same 49-second edit, each with its own Caffold screens, spoken
dialogue and captions.

[Creative brief](walk/CONCEPT.md) · [Scene guide](walk/SCENES.md) · [Produce the film](walk/PRODUCTION.md) · [Review the dialogue](walk/VOICE-REVIEW.md)

### [Music](music/README.md)

*Flow* is the score for the homepage introduction. The music, interface
sounds and phone alert at 69.7 seconds share one stereo master.
The [score's cue sheet](music/flow/source.csv) tracks the timing of
the [picture edit](video/film-locales/cues.csv).

[Listen to Flow](music/flow/flow.m4a) · [Creative brief](music/flow/CONCEPT.md) · [Render the master](music/flow/README.md#render-the-master)

## Development

Use Node.js 26.13.0. The website and each film can capture a different
revision of Caffold. They share the same fonts. *Flow* follows the
introduction's cue sheet and needs no Caffold checkout.

### Shared capture setup

To capture the product on Apple silicon, install npm, Git, tar, rustup
and Xcode Command Line Tools. The product checkout specifies its Rust
toolchain. The first run needs network access and several GB of free
space for the debug build. From the repository root, prepare the fonts
with `node fonts/prepare.mjs`, then run the command for your project.

| Project | Product revision in [caffold.lock.json](caffold.lock.json) | Prepare the checkout |
| --- | --- | --- |
| Website | `commits.site` | `node tools/product.mjs site` |
| Introduction | `commits.video` | `node tools/product.mjs video` |
| The Third Star | `commits.walk` | `node tools/product.mjs walk` |

Each project's tools select its own revision automatically. Running
`node tools/product.mjs` without a project prepares the website. To check
that setup, [install the site dependencies](site/README.md#local-setup)
and [capture a sample](fonts/README.md#review-a-change).

### Product revision and release readiness

When refreshing a project, update only its full 40-character Git SHA in
[caffold.lock.json](caffold.lock.json), then prepare that checkout again.
For example, you can refresh website screenshots while both films keep
their approved revisions. [Product setup](tools/product.mjs) caches each
revision in `.cache/caffold/<commit>/`. Projects with the same SHA reuse
the same checkout. Keep it clean and make product changes upstream.
The [font lock](fonts/fonts.lock.json) pins typefaces separately.

`readyFor` records manual approval of the website for a Caffold release.
Keep it `null` during website review and set it to the exact release tag
(for example, `"v0.39.0"`) on approval. Changing a film's capture revision
alone leaves that approval intact. When the site adopts a new film through
its [CDN mapping](site/src/media.ts), reopen website review and clear
`readyFor` until the change is approved.

## Credits and licenses

We license our original work on the website, both films, the score *Flow*
and the production tools under the [Apache License 2.0](LICENSE).
See [NOTICE](NOTICE) for attribution.

- [Site credits](site/README.md#credits-and-licenses) cover Caffold code,
  brand assets and dependencies.
- [Font sources and licenses](fonts/README.md) apply to the site and both films.
- [Media credits for *The Third Star*](walk/README.md#credits-and-licenses)
  explain how the license applies to each type of media. The
  [source inventory](walk/assets/manifest.json) lists the footage, stills
  and audio mixes with their hashes.
