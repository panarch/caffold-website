# Caffold introduction

One project board, seven scheduled checks and a decision that needs a person.
The film runs **117 seconds** at **1920 × 1080, 30 fps**. Twelve languages
share the same 3,510 frames of choreography, in light and dark themes.
Each of the 24 MP4s includes the complete [Flow score](../music/flow/CONCEPT.md).

| For | Start with |
| --- | --- |
| The story and the camera | [Creative brief](CONCEPT.md) |
| What happens in each of the 15 scenes | [Scene guide](SCENES.md) and [frame cues](film-locales/cues.csv) |
| Capture, translation, sound, export and checks | [Production guide](PRODUCTION.md) |
| Board layout and changes | [Fictional project](fixtures/scene.json), [board fixture](fixtures/board.mjs) and [camera](film-locales/board.ts) |
| Editing and playback | [Timeline](film-locales/timeline.ts), [composition](film-locales/ui.ts), [devices](film-locales/device.ts) and [player](film-locales/player.js) |

## Watch a local build

Run commands from the repository root. With the preview prepared, serve only
the output directory on loopback. Skip this command if the review server is
already running there.

```sh
python3 -m http.server 41783 --bind 127.0.0.1 --directory video/preview
```

Open the [interactive player](http://127.0.0.1:41783/film-locales/) or
the [MP4 viewer](http://127.0.0.1:41783/film-locales/mp4.html).
For a quick continuity check, open the same frame in
[Korean light](http://127.0.0.1:41783/film-locales/?lang=ko&theme=light&f=2293)
and [Arabic dark](http://127.0.0.1:41783/film-locales/?lang=ar&theme=dark&f=2293).
The sentence should stay still while the phone becomes a tablet.

## What comes with the repository

The source includes the fictional board, product mark, fonts and licenses,
scripts, translations, shot timing and checks. Git excludes the captured
screens in `video/.captures/` and all outputs in `video/preview/`, including
MP4s and their manifest. A fresh checkout needs a separate Caffold build to
[capture the picture](PRODUCTION.md#capture-the-picture).

**The WAV is generated locally.** The checked-in [M4A](../music/flow/flow.m4a)
is for listening. To render the master and select it for every preview, run

```sh
(cd music/flow && node render.mjs && node verify.mjs) &&
  node video/film-locales/music.mjs
```

This step prepares audio only. The [production guide](PRODUCTION.md) covers
the remaining steps and the limits of reproducing the original capture.
There is no automated pipeline from a clean checkout through publication.

## Website handoff

The deliverables are `video/preview/film-locales/caffold-{locale}-{theme}.mp4`
and the adjacent `mp4.json`. The [site's video table](../site/src/media.ts)
maps language and theme to a file at the configured CDN. The site does
not need the capture workspace, browser player or separate WAV. Check
the filenames and hashes before changing the site's media version.
The tools here do not upload or deploy anything.
