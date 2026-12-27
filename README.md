# Caffold Website

[Visit caffold.dev](https://caffold.dev/) · [Explore the Caffold app](https://github.com/panarch/caffold)

This repository contains the Caffold website and the two films it plays.
Each project has its own build, review process and pinned Caffold revision.
The site streams the approved films from the CDN, so you can build the
website without rendering either film.

## Explore the projects

### [Website](site/README.md)

The site lets visitors explore a fictional Caffold project through guides,
use cases and product screenshots in 12 languages and two themes. It
selects the [published films](site/src/media.ts) when a visitor presses play.

[Run the site](site/README.md#local-setup) · [Capture product screens](site/CAPTURES.md#first-capture) · [Verify a build](site/README.md#verification)

### [Caffold introduction](intro/README.md)

The 117-second homepage introduction follows a project from seven scheduled
checks to a decision that needs a person. A shared timeline moves the camera
across the board in all 24 editions, one for each language and theme.

[Creative brief](intro/CONCEPT.md) · [Scene guide](intro/SCENES.md) · [Produce the introduction](intro/PRODUCTION.md)

**[Flow](intro/music/README.md)** is the introduction's original score.
The music, interface sounds and phone alert at 69.7 seconds share one
stereo master. You can render it independently with Node.js.

[Listen to Flow](intro/music/flow/flow.m4a) · [Read the composer's notes](intro/music/flow/CONCEPT.md) · [Render the master](intro/music/flow/README.md#render-the-master)

### [The Third Star](walk/README.md)

In *The Third Star*, a game developer starts a conversation with a PM bot
at their desk and continues it through Voice Chat on a walk. All 12 editions
share the same 49-second edit, each with its own Caffold screens, spoken
dialogue and captions.

[Creative brief](walk/CONCEPT.md) · [Scene guide](walk/SCENES.md) · [Produce the film](walk/PRODUCTION.md) · [Review the dialogue](walk/VOICE-REVIEW.md)

## Development

Use Node.js 26.13.0. All three projects share the [fonts](fonts/README.md)
and the [product setup tool](tools/product.mjs).

### Shared capture setup

To capture the product on Apple silicon, install npm, Git, tar, rustup
and Xcode Command Line Tools. The product checkout specifies its Rust
toolchain. The first run needs network access and several GB of free
space for the debug build. From the repository root, prepare the fonts
with `node fonts/prepare.mjs`, then run the command for your project.

| Project | Product revision in [caffold.lock.json](caffold.lock.json) | Prepare the checkout |
| --- | --- | --- |
| Website (`site/`) | `commits.site` | `node tools/product.mjs site` |
| Caffold introduction (`intro/`) | `commits.intro` | `node tools/product.mjs intro` |
| The Third Star (`walk/`) | `commits.walk` | `node tools/product.mjs walk` |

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
