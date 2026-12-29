# Caffold website

[Open the site](https://caffold.dev/) · [Repository guide](../README.md) · [Capture product screens](CAPTURES.md)

This directory builds the public website as a static, client-rendered
TypeScript and Lit application. The homepage, getting started guide,
feature catalog, six use cases, reference and changelog share one shell.
Visitors can explore a fictional project in 12 languages and two themes
without connecting to a Caffold server.

## Local setup

Use the [repository's Node.js version](../README.md#development) and run
the commands below from `site/`. The capture tools import TypeScript
directly. Prepare the [shared fonts](../fonts/README.md) on first use and
whenever the font lock changes.

```sh
node ../fonts/prepare.mjs
npm ci
npx playwright install chromium webkit
```

**Check for product screens before building.** Git excludes the WebP
screens in `public/assets/scenes/`, the PNGs in `public/assets/brand/`
and their JSON capture records under `tools/`.

| What you have | What to do |
| --- | --- |
| A fresh checkout or missing scenes | Follow [First capture](CAPTURES.md#first-capture) to prepare the pinned product build and capture all scenes. |
| All WebP scenes and records, but no sharing images | With the pinned product prepared, run `npm run capture -- share` to [capture the social cards](CAPTURES.md#social-cards). |
| A complete, matching set of images and records | Go straight to the build below. The site needs no local product build or film exports. |

Full captures run languages in parallel. See [parallel capture](CAPTURES.md#parallel-capture)
to limit browser concurrency or rerun one language.

```sh
npm run build
npm run serve
```

Open the URL printed by the server. It binds to a free loopback port and
prints the Korean homepage. Open `/` on that port to test language selection,
or try `/en/docs/board/#create` to test a deep link. Run `npm run build`
again after edits, then refresh. To choose a free port yourself, use
`npm run serve -- 57958`.

### Build output

[TypeScript](tsconfig.json) checks the source and emits modules into
`.build/app/` for the capture and verification tools. The
[build script](tools/prepare.mjs) uses esbuild to bundle the application,
Lit and all 12 translations into one external `site.js`. It combines the
site styles, regional font rules and keyboard hints in that order into
one external `site.css`.

Each successful build replaces `dist/` with a fresh output.

- Each public path has an `index.html` built from the [same template](public/index.html).
  Its language, direction, title, description, canonical URL, language
  alternatives and social cards are available before JavaScript runs.
  Lit renders the body and updates the metadata during navigation.
- The [page list](src/pages.ts) comes from the navigation, use cases and
  manual for each supported language. [HTML and sitemap generation](tools/pages.mjs)
  and the browser inventory share these paths. A fragment such as
  `#create` selects a section within a page.
- The root uses English metadata until the browser selects a language.
  The `x-default` link points to the root for homepages and to the
  equivalent English page for deeper links. Public URLs use
  `https://caffold.dev` even in local previews.
- `sitemap.xml` includes the root and all localized pages. `robots.txt`
  points to it. Open Graph and Twitter use the same [board image](tools/share.mjs)
  for each language. The root and English pages use `/assets/brand/og.png`.
  Other languages use `/assets/brand/og-<locale>.png`, preserving the case
  of `zh-Hans` and `zh-Hant`.
- `assets/<id>/` contains the JS, CSS, Caffold mark, Geist fonts and
  screenshots. The [asset ID](tools/output.mjs) is the SHA-256 of the
  sorted relative paths and their content hashes. Lazy images resolve
  against the running module and local fonts against the stylesheet.
- `licenses/` holds the third-party notices.

Serve **only `dist/`**. Resolve directory URLs to their own `index.html`
and serve `404.html` with HTTP 404 for missing pages and assets. The
[local server](tools/serve.mjs) follows these rules. The installer remains
the responsibility of the product release.

## Find the right source

| Change | Start here |
| --- | --- |
| Home, getting started, changelog, navigation or player | [Lit shell and routing](src/main.ts), [site styles](public/site.css) |
| Feature or use case | [Feature groups and links](src/content.ts), [directory copy and story decisions](src/explore.locale.ts), [requests and longer guides](src/content.locale.ts), [scene order and follow-ups](src/paths.ts) |
| Keyboard controls, Voice Input and Voice Chat | [Manuals](src/controls.ts), [instructions](src/controls.locale.ts), [shared call text](src/voice-chat.locale.ts), [call examples](tools/capture.locale.ts) |
| Reference article or section link | [Articles](src/docs.ts), [section definitions and 34 question destinations](src/reference.ts), [detailed procedures and troubleshooting](src/help.ts) |
| Screenshot, caption or alternative text | [Capture guide](CAPTURES.md), [scene descriptions](src/scenes.ts) |
| Language or translation | [Supported languages and translator](src/locales.ts), the feature's matching `*.locale.ts` file, [capture text](CAPTURES.md#change-a-scene) |
| Keyboard interaction | [Action hints](src/hints.ts), [hint geometry](src/hint-model.ts), [scroll mode](src/scroll.ts) |
| Caffold introduction | [Playback mapping](src/media.ts), [introduction handoff](../intro/README.md#website-handoff) |
| The Third Star | [Playback mapping](src/media.ts), [film handoff](../walk/PRODUCTION.md#package-an-approved-version) |

### Editing a guide

Getting started takes one CLI from setup to a verifiable answer. In Features,
explain what a capability does and show it in the product. In Use Cases,
show the request, the evidence and the decision the reader can make.
Put exact steps and recovery instructions in Docs. Each directory opens
on its own index. Feature search uses the catalog and Docs search looks
inside sections, including prompts and commands.

Keep page slugs and section IDs stable across languages. For example, the
board creation section uses `#create` in both `/en/docs/board/` and
`/ko/docs/board/`. When moving a section, check incoming links and the
destination table as well as the visible navigation.
Voice Input keeps the `docs/input/` path. The router carries earlier
keyboard and call bookmarks on that path to `docs/keyboard/` and
`docs/voice-chat/`, keeping the language, query and section ID.

Describe the visitor's goal, who receives the request, and what the visitor
can inspect afterward. Keep the recipient outside the copyable text.
The capture scripts reuse the guide's example requests. When a request
changes, review the [fixture replies](tools/capture.locale.ts) and
recapture the affected screens. Keep the example outcome specific to the
fictional project.

### Languages and themes

An explicit URL language wins. On `/`, the site uses a saved manual choice,
then the first supported browser preference, then English. Visiting a direct
link or using the browser default leaves the saved choice intact. Chinese
uses `zh-Hans` and `zh-Hant`. Arabic uses RTL layout with LTR commands and
version numbers.

The active language selects a [versioned stylesheet](../fonts/fonts.lock.json)
for Korean, Japanese, Chinese or Arabic. The public build requests it
from jsDelivr. The offline checks serve the same font versions from the
local cache. See [type review](../fonts/README.md#review-a-change) for
the live CDN check and a desktop and phone comparison.

Each feature keeps its text next to the code that uses it. For example,
[content.ts](src/content.ts) calls `t(localeCopy.pmPrompt)`. Edit the
`pmPrompt` entry in [content.locale.ts](src/content.locale.ts) to change
the request in the guide and the corresponding screenshot fixture.
Choose a stable key for each new message and supply all 12 translations
under that key. Keep placeholders such as `{os}` in every translation.

Run `npm run build` and `node tools/content-check.mjs` to check message
coverage, placeholders and the [capture inputs](CAPTURES.md#change-a-scene).
The [introduction](../intro/README.md) shares the site's language list
and keeps its own script. [The Third Star](../walk/README.md) includes
its own dialogue and audio mixes.

### Updating the home film

The [introduction production guide](../intro/PRODUCTION.md#encode-and-verify-the-mp4s)
describes the local exports. Use the approved `mp4.json` for the target
version. The v4 manifest has SHA-256
`33880c434f35343462bcf79226b7912cc6b79fd2ccfe71581ccd6fddd3e9dfc9`.
Match all 24 `lang`, `theme` and `file` entries to [the site mapping](src/media.ts),
preserving the case of `zh-Hans` and `zh-Hant`. Check file sizes and hashes
before changing the CDN version. Update the expected URLs in the
[film checks](tools/movie-check.mjs) and [navigation checks](tools/check.mjs).

The poster is the localized `board-review` capture. Pressing play selects
one MP4 under `https://cdn.caffold.dev/intro/v4/` using the active language
and resolved light or dark theme. The file includes the full soundtrack.
Playback keeps its selected file across theme changes. Closing the player
releases the source. Neither the build nor the browser fetches a manifest.

### The Third Star

The [walk story](src/walk.locale.ts) at `/<locale>/use-cases/walk/` uses
a shared poster and localized captures from the `walk` and `calls` groups.
The v0.39.0 announcement on the homepage and the walk story both play
`https://cdn.caffold.dev/walk/v2/the-third-star-<locale>.mp4` on demand.
Both themes use the same cut for each language. The picture includes
the dialogue, so the player uses no separate caption track or
`crossorigin` attribute. The site build needs no local film exports.

## Verification

The browser checks use Playwright. If the binaries are missing, run
`npx playwright install chromium webkit` from this directory.

| Command | Coverage |
| --- | --- |
| `node tools/content-check.mjs` | Checks file hashes, page metadata, language alternatives, sitemap, social images, bundle imports, local assets, captures, translations and guides. No browser is needed. |
| `npm run check` | Rebuilds and checks every public HTTP response against the manifest, including separate checks for missing pages and assets. Chromium and WebKit test navigation, direct entry, reloads, mobile layouts, keyboard controls, image viewing and selection of 24 home and 12 walk film URLs. CDN requests are intercepted. |
| `npm run check:video` | Rebuilds and streams both films from the actual CDN. Covers Korean light in Chromium and Traditional Chinese dark in mobile WebKit, including seeking, fullscreen and focus return. |
| `node tools/language-check.mjs` | Uses the current build to check language switching, saved choices, fragments and narrow layouts. |
| `node tools/font-review.mjs` | Checks the actual heading fonts in Chromium and writes `review/fonts/index.html`. Add `--cdn` to use the live regional stylesheets. |
| `node tools/review.mjs` | Generates a [local gallery](CAPTURES.md#compare-the-results) from the current build and captures. |

For a quick manual pass, open the homepage and press `F` to select the
poster. Close the player with `Esc` and check that focus returns. Open a
guide, press `S` to select a scrollable area, and use `J` or `K` to move.
Press `?` for the keyboard guide. Switch to Arabic on a section link, reload
and go back. The heading and active navigation item should still agree.

Browser checks use simulated viewports and fixture data. Review translations,
physical devices, assistive technology and OS input methods separately.

### GitHub Actions

The [Website workflow](../.github/workflows/website.yml) runs on pushes to
`main` and manually from Actions. It skips pushes confined to `intro/`,
including the score in `intro/music/`. A newer run on the same ref cancels
the previous run.

1. **Prepare.** Read the matrix from [the site's languages](src/locales.ts),
   verify the locked fonts and run `node tools/product.mjs --build-only` once.
   The job packs the fonts and server together, preserving the executable bit.
2. **Capture.** Each language job restores the archive and runs
   `node tools/product.mjs --use-prebuilt` to fetch the pinned product source
   and install its test dependencies and Chromium. It runs
   `node site/tools/capture.mjs --locale="$LOCALE"` for both themes. Each
   artifact keeps the WebP files, one social PNG and JSON records together relative to `site/`.
3. **Build and check.** Merge the language artifacts under `site/` and restore
   the fonts. From `site/`, run `npm ci`, `npm run build` and
   `node tools/content-check.mjs`. The static site is in `site/dist/` on that
   runner. Run `npm run check` locally for Chromium and WebKit interaction tests.

The intermediate artifacts expire after one day. Website checks can run
with `readyFor` set to `null`. For a product release, fix the website commit
and check [release readiness](../README.md#product-revision-and-release-readiness)
first. For the separate deployment step, keep the verified `site/dist/` and
its companion `site/.build/assets.json` together. The manifest records
`assetId` and the SHA-256 of every file by path relative to `dist/`.

The product release process can serve the checked files at their generated
paths without rewriting HTML or rebuilding JavaScript. When switching the
shell, retain previous asset directories so open tabs can fetch images and
fonts from their original build. The local preview serves one build at a time.

## Credits and licenses

The site adapts content and UI code from
[Caffold v0.36.0](https://github.com/caffold/caffold/tree/a37ad90b65c2fce98aee6cc8cf80e547096f3cfd).
For the product revision behind a screenshot, see
[capture inputs and outputs](CAPTURES.md#capture-inputs-and-outputs).

- [Caffold, Apache 2.0](public/licenses/Caffold.txt) — The site adapts
  `frontend/action-hints/model.ts` and `components/dialog.css` under
  `frontend/action-hints/`, theme tokens from `frontend/styles.css`, and
  language matching from `frontend/localization.ts`. Scroll controls follow
  `frontend/keyboard-navigation.ts`, its control, model and HUD modules,
  and `frontend/scroll-scope.ts`. Site controls operate on page elements.
- The Caffold mark comes from `website/docs/assets/brand/caffold.png`.
  The [shared font guide](../fonts/README.md) lists the Geist files,
  Pretendard and the four Noto families. Their
  [licenses](../fonts/licenses/) ship in `dist/licenses/`.
- The header uses the [GitHub mark from Octicons](https://github.com/primer/octicons/blob/29e4a4b83fd280f6bb05ac903e5ea36aa80001b7/icons/mark-github-24.svg)
  under the [MIT license](public/licenses/Octicons.txt).
- [Dependencies](package.json) include Lit and Lucide. The build copies
  their package license notices into `dist/licenses/` alongside the
  Caffold and font notices.
