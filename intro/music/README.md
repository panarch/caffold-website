# Music for the Caffold introduction

*Flow* is the original score for the [Caffold introduction](../README.md).
The [score's cue sheet](flow/source.csv) follows the timing of the
[picture edit](../film-locales/cues.csv). If the edit changes, compare the
two cue sheets before [selecting the new mix](../PRODUCTION.md#timing-and-sound).

| Score | Listen | Read | Reproduce |
| --- | --- | --- | --- |
| Flow · Caffold introduction, 1:57 | [M4A](flow/flow.m4a) | [Creative brief](flow/CONCEPT.md) | [Rendering and verification](flow/README.md) |

## Working on the score

The renderer uses Node.js, the files in [flow](flow/) and the synthesis
and metering modules in [lib](lib/). You can work on the score without a
Caffold checkout or captured screens. Keep experiments in the ignored
`.local/` directory. WAV masters, stems and timing reports go in
`flow/renders/`.

When publishing a piece, include its listening copy in the same change as
the source and documentation. Add an explicit exception for that M4A in
[`.gitignore`](.gitignore). For a revision, update the same paths so the
Git history pairs each version of the score with its sound.
