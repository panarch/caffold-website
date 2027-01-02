# Product screenshots

[Website setup](README.md#local-setup) · [Capture script](tools/capture.mjs) · [Scene descriptions](src/scenes.ts)

The site shows the Caffold application running a fictional project.
A complete set has 85 scenes and 52 additional narrow versions. Each
comes in 12 languages and two themes, for a total of 3,288 WebP files.
The same run captures 12 localized PNGs for link previews.
The [Caffold introduction](../intro/PRODUCTION.md) and
[*The Third Star*](../walk/PRODUCTION.md) capture their own scenes.

## Release snapshots

Starting with the v0.37.0 Lumen board, the release notes author keeps the
English scene and capture source locally. Use that scene with the pinned
product and site fonts. Match the names in each translated example and
check the flow in both themes. Keep the reviewed WebPs in Git under
`public/assets/releases/<version>/<scene>/<locale>-<theme>.webp`.
Regular captures leave these files alone. The build copies them as-is,
so older releases keep the screens they shipped with.
The four v0.38.0 scenes (planning, shared board, conversation switcher,
and calendar) add 96 snapshots outside the regular capture set.
The seven v0.39.0 scenes add 168 snapshots. Keep the approved English
workspace in dark mode and the other six English originals in light mode.
For the other variants, use the same Moonwater conversation and call
controls. Keep all six turns visible, allowing a taller call window
when translations wrap.

The four v0.40.0 scenes add 96 snapshots. Keep the approved English
Goose settings in dark mode and the other three originals in light mode.
The trail comparison is a sample web page. Match its routes and the
preview list to the translated request. The list height varies with
the translated descriptions.

The v0.40.1 calendar adds 24 snapshots. Keep both English originals.
Show the month picker with April 2027 selected and Today at the bottom.
The regular calendar scene uses a different month.

## First capture

Complete [local setup](README.md#local-setup) through the dependency
installation. Run the following commands from `site/`. The first command
prepares the website's [`commits.site` revision](../caffold.lock.json) if needed.

```sh
node ../tools/product.mjs site
node tools/capture.mjs --sample --locale=ko
```

Check the board and issue under `review/fonts/ko/` first. The sample
records the faces Chromium used for the title. A full run replaces the
site images and their records. Use a separate workspace if you need to
preserve a set. For a complete capture, run

```sh
npm run capture
npm run check
```

## Parallel capture

`npm run capture` compiles the site once and runs one process per locale.
By default, the [runner](tools/capture-all.mjs) uses the parallelism
available to Node.js, up to the number of locales. Each process has its
own server, browser and output paths. It captures both themes and all
requested groups in sequence.

| Goal | Command from `site/` |
| --- | --- |
| Limit the run to four concurrent browsers | `npm run capture -- --jobs=4` |
| Process all locales sequentially | `npm run capture -- --jobs=1` |
| Capture only Korean | `npm run capture -- --locale=ko` |
| Refresh two [groups](#change-a-scene) in dark mode | `npm run capture -- --jobs=4 planning actions --dark` |

Locale IDs are case-sensitive, including `zh-Hans` and `zh-Hant`.

Each log line from a worker starts with its locale. If a worker fails,
the runner stops starting new locales, waits for active workers and exits
with an error. After fixing the cause, rerun the failed and unstarted
locales or repeat the original command. Run `npm run check` on the full set.

## Capture inputs and outputs

The capture tools take the executable, fake Codex, test helpers, Playwright
and Sharp from `.cache/caffold/<commit>/` under the repository root.
They check the clean checkout and server build label. [Browser-only font
rules](../fonts/capture.mjs) add the regional fallback.

[The capture script](tools/capture.mjs) starts a loopback product server
with temporary home, data, project and worktree directories. It registers
a browser with that server through the product's test helper and shares
the session in memory across that run's browser contexts. It supplies
[board data](tools/fixtures.mjs), synthetic conversations and mocked
responses. [Settings and task scenes](tools/manual.mjs) use the product's
manual test helpers. The device list, previews, models, terminal output
and notifications are examples. The capture process does not require a
real project or account.

The scripts replace the selected WebP files in `public/assets/scenes/` and
write matching group records under `tools/`. English uses the top level of
each directory. Other languages use a locale subdirectory. Keep both sets
together. Git ignores both. [The manifest reader](tools/manifest.mjs) treats
every JSON file under `tools/` as a capture record.

Changing the product or font lock leaves existing images in place.
To check which source produced a screenshot, look up its scene ID in
the group JSON. Each frame records the product commit and image SHA-256.
The group records the build ID and Chromium version. If a frame lacks
a commit and you need to verify its source, recapture its group.

The build reads image dimensions from those records before images load.
A successful TypeScript compile alone does not verify a complete set.
If a run stops early, rerun the affected groups and check the whole set
before reviewing the build.

## Social cards

The `share` group captures the [design review board](tools/fixtures.mjs)
once per language in light mode. [The capture script](tools/share.mjs)
places the Caffold mark and both lines of the [homepage headline](src/main.locale.ts)
above the real product list and cards. It keeps the group titles in view
and crops the bottom of the board to fit 1200 × 630 pixels.

After changing the headline, mark, board fixture or fonts, run
`npm run capture -- share` from `site/`. For one language, run
`npm run capture -- share --locale=ko`. A dark-only run skips this group.
Keep each `public/assets/brand/og*.png` with its corresponding
`tools/share.json` or `tools/<locale>/share.json`. The build checks the
file hash and headline before replacing the preview. Keep
[the image description](src/pages.locale.ts) in sync with the board.

## Change a scene

1. Find the scene ID in [the feature map and page sequences](src/paths.ts) or
   [the reference](src/reference.ts) or [detailed help](src/help.ts).
   The `help` group captures folder recovery, fonts, the approval model and
   language servers independently of notification settings.
   The `approval` group shows an automatic decision in command output
   using a simulated test run. The narrow `calendar` capture opens the
   month and year picker.
   The `switcher` group opens the conversation switcher with T. The
   `dictation` group shows recording controls using a synthetic audio
   signal. It cancels the recording with transcription requests blocked.
   The `calls` group captures Voice Chat settings, contacts, the dial dialog,
   a live call, the board with the active call bar and the saved transcript.
   It uses a silent synthetic input,
   a local socket mock and translated sample messages. No microphone,
   provider key or paid voice session is needed.
   The `walk` group uses [localized game data](src/walk.locale.ts) for the
   opening chat, simulated call, event board and PM report. It follows
   the report link to capture the design note. The dial screen comes
   from `calls` and the poster lives in `public/assets/walk/` separately.
   The `pullRequest` group captures `github-pr` and `github-pr-compact`
   using the product's sample pull request #214. The controls follow the
   selected language and the sample pull request itself stays in English.
   The `board-review` scene is also the homepage poster.
2. Edit all 12 translations together under the same key in the matching
   locale module. Use [fixtures](tools/fixtures.locale.ts) for board data
   and shared labels, [capture](tools/capture.locale.ts) for conversations
   and selectors, and [manual](tools/manual.locale.ts) for manual examples.
   Reuse the [guide](src/content.locale.ts) or [docs](src/docs.locale.ts)
   key for a prompt visitors can copy. The [capture language](tools/sample.mjs)
   selects the text before it enters the product. Keep placeholders such
   as `{task}`, `{issue}`, `{note}`, `{file}` and `{branch}` intact.
3. Update [alternative text and captions](src/scenes.locale.ts) and check
   their [scene IDs](src/scenes.ts). Describe what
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
`review/screens.html` directly in a browser. The first section shows
the social cards together. Select a scene or language,
compare both themes and expand **Narrow screens** where available. Select
an image to inspect its original file. The gallery links to local images,
so keep it inside `site/review/`. The gallery and browser test screenshots
stay outside Git and `dist/`.
