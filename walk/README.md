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
| Which parts you can reuse under Apache 2.0 | [Credits and licenses](#credits-and-licenses) |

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

## Credits and licenses

We license our original contributions to *The Third Star* under the
[Apache License 2.0](../LICENSE). These include the script, translations,
editing, animation, compositing, sound mixing and production code.
See [NOTICE](../NOTICE) for attribution.

- **Stills and sound.** We used OpenAI ImageGen for the [stills](assets/plates/)
  and OpenAI Sound for the synthetic voices, music and effects in the
  [twelve mixes](assets/audio/). We grant our rights in these files under
  Apache 2.0 to the extent permitted by applicable law and
  [OpenAI's terms](https://openai.com/policies/terms-of-use/).
- **Footage.** We used Kling AI for the [five video takes](assets/footage/).
  We do not offer the underlying footage under Apache 2.0. See the
  [Kling AI terms](https://kling.ai/docs/user-policy) and section 3.1.2
  of the [paid service terms](https://kling.ai/docs/payment-policy) for
  the scope of commercial use and the exception for competing products
  and services.
