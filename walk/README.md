# The Third Star

A developer walks away from a desk with one question still open. If the fish
is invisible at night, where should a player cast? A call to the Caffold PM
picks up the conversation, takes a detour through a weekend release, and
comes back to the fish.

The film runs **49 seconds** at **1920 × 1080, 30 fps**. Twelve editions
share the picture edit. Each has its own Caffold screens, spoken mix,
on-screen dialogue, and WebVTT track.

| To explore | Start here |
| --- | --- |
| Why the walk, the empty chair, and the third star matter | [Creative brief](CONCEPT.md) |
| What the audience sees and hears, frame by frame | [Scene guide](SCENES.md) and [edit decisions](composition/edit.json) |
| How to reproduce the film or refresh the interface | [Production guide](PRODUCTION.md) |
| How to review or replace a performance | [Voice review](VOICE-REVIEW.md) |
| Which media files to keep | [Source inventory and hashes](assets/manifest.json) |

## Rebuild and watch

After [preparing the tools, fonts, and product](PRODUCTION.md#prepare-the-workstation),
run these commands from the repository root.

```sh
node walk/tools/build.mjs
python3 -m http.server 41784 --bind 127.0.0.1 --directory walk/preview
```

Open [the film in English](http://127.0.0.1:41784/?lang=en),
[the handoff in Korean](http://127.0.0.1:41784/?lang=ko&t=20) or
[the reply in Arabic](http://127.0.0.1:41784/?lang=ar&t=44.5).
The player keeps the current time across language changes. Its footer links to
the MP4, caption file, and checksums.

The [capture](fixtures/capture.mjs) runs a temporary local Caffold workspace.
The characters, game studio, project data, and call are fictional. The build
uses the finished takes and mixes directly. It requires no generation account,
microphone, earlier export, or running review server.

After final approval, [package the reviewed preview for the PM](PRODUCTION.md#package-an-approved-version)
with a new version number. Rebuilding the preview leaves previous deliveries intact.
