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

Use Node.js 26.13.0. You can build each project independently. The site
and both films share the same Caffold revision and fonts. Rendering
*Flow* requires only Node.js and the files in `music/`.

### Shared capture setup

To capture the product on Apple silicon, install npm, Git, tar, rustup
and Xcode Command Line Tools. The product checkout specifies its Rust
toolchain. The first run needs network access and several GB of free
space for the debug build. Run these commands from the repository root.

```sh
node fonts/prepare.mjs
node tools/product.mjs
```

To check the setup, [install the site dependencies](site/README.md#local-setup)
and [capture a sample](fonts/README.md#review-a-change). The sample uses
fictional data and leaves regular captures and film exports in place.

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

## Credits and licenses

- [Site credits](site/README.md#credits-and-licenses) cover Caffold code,
  brand assets and dependencies.
- [Font sources and licenses](fonts/README.md) apply to the site and both films.
- [The Third Star source inventory](walk/assets/manifest.json) records the
  origins and hashes of the footage, stills and audio mixes.
