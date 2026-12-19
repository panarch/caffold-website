# Music

Each score lives alongside its creative brief, source, edit cues, rendering
instructions and one M4A listening copy. The brief records the choices for
that piece. Shared synthesis and metering code lives in [lib](lib/).

| Score | Listen | Read | Reproduce |
| --- | --- | --- | --- |
| Flow · Caffold introduction, 1:57 | [M4A](flow/flow.m4a) | [Creative brief](flow/CONCEPT.md) | [Rendering and verification](flow/README.md) |

## Keeping a score

Keep experiments in the ignored `.local/` directory. Render WAV masters,
stems and timing reports into each score's `renders/` directory. The video
editor can use the master directly. A clean checkout can rebuild it from
the score without the video project.

When publishing a piece, include its listening copy in the same change as
the source and documentation. Add an explicit exception for that M4A in
[`.gitignore`](.gitignore). For a revision, update the same paths so the
Git history pairs each version of the score with its sound.
