# Product screenshots

[Website setup](README.md#local-setup) · [Capture script](tools/capture.mjs) · [Scene descriptions](src/scenes.ts)

The site shows the Caffold application running a fictional project.
A complete set has 62 scenes and 32 additional narrow versions. Each
comes in 12 languages and two themes, for a total of 2,256 WebP files.
The film has its own [production process](../video/PRODUCTION.md).

## First capture

Run `npm ci` in `site/` if you have not installed the site dependencies.
All commands here run from that directory. Prepare a separate Caffold
checkout with the following inputs.

- A built frontend, the executable `target/debug/caffold` and the test
  double `caffold/tests/fixtures/fake-codex`.
- The product's `frontend/tests/` helpers and its own
  `frontend/node_modules/` containing Playwright, `@playwright/test` and Sharp.
  Install Chromium for that Playwright version.
- A product build compatible with the selectors and test fixtures. The
  reference captures used build `62b95bd1-dirty.1797525550` and Chromium
  `149.0.7827.55`. The checkout included local changes, so the
  [base commit](https://github.com/panarch/caffold/commit/62b95bd1ecfb71bf020ab04853f49e9c48677882)
  alone cannot guarantee identical pixels.

Set `CAFFOLD_FIXTURE_ROOT` to the product checkout, replacing the path below.
Its default is `../../codger-worktrees/release-notes-v0.36.0` relative to
`site/`.

```sh
export CAFFOLD_FIXTURE_ROOT=/path/to/caffold
npm run capture
npm run check
```

[The runner](tools/capture-all.mjs) processes one locale at a time.
[The capture script](tools/capture.mjs) starts a loopback product server
with temporary home, data, project and worktree directories. It supplies
[board data](tools/fixtures.mjs), synthetic conversations and mocked
responses. [Settings and task scenes](tools/manual.mjs) use the product's
manual test helpers. Model names, terminal output and notifications are
examples. The capture process does not require a real project or account.

The scripts replace the selected WebP files in `public/assets/scenes/` and
write matching group records under `tools/`. English uses the top level of
each directory. Other languages use a locale subdirectory. Keep both sets
together. Git ignores both. [The manifest reader](tools/manifest.mjs) treats
every JSON file under `tools/` as a capture record.

The build reads image dimensions from those records before images load.
A successful TypeScript compile alone does not verify a complete set.
If a run stops early, rerun the affected groups and check the whole set
before reviewing the build.

## Change a scene

1. Find the scene ID in [the page sequences](src/paths.ts) or
   [the reference](src/reference.ts). For example, `board-review` is also
   the homepage poster.
2. Update the English fixture and its [language samples](tools/samples/).
   The [sample lookup](tools/sample.mjs) also supplies localized selectors.
   Keep numbered link placeholders such as `{0}` intact.
3. Update [alternative text and captions](src/scenes.ts). Describe what
   the screenshot shows in `scenes`. Use `sceneNotes` for a visible caption
   when it helps the reader interpret the result.
4. Recapture the affected groups. Rebuild and check the result.

For example, refresh the Korean project and narrow board views in both themes.

```sh
node tools/capture.mjs --locale=ko projectScenes boards narrow
npm run check
```

For a single theme, add `--light` or `--dark` to the capture command.
For a device-specific change, run one of these commands after the initial
capture. Each updates that part of the development group for every locale.

```sh
node tools/capture-all.mjs development --laptop
node tools/capture-all.mjs development --phone
```

The device comparison uses a 1024 × 640 laptop viewport and a 430 × 873
phone app viewport. The site draws the frames and the phone's 59-pixel
status area. Opening a screenshot shows the original app view.

## Compare the results

After a build or `npm run check`, run `node tools/review.mjs`. Open
`review/screens.html` directly in a browser. Select a scene or language,
compare both themes and expand **Narrow screens** where available. Select
an image to inspect its original file. The gallery links to local images,
so keep it inside `site/review/`. The gallery and browser test screenshots
stay outside Git and `dist/`.
