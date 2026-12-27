# Reviewing dialogue for The Third Star

The editor runs the first listening pass before asking the viewer for a verdict.
Keep a reference cut, a separate candidate and a short decision log per locale.
Use a private workspace for raw voice files and comparisons. The approved
mixes and waveform data in this project are sufficient for an ordinary build.

## Before recording

1. Listen to the reference with captions hidden. Write down who is speaking,
   what they just heard and what their reply changes. A listener should be able
   to follow the request, QA handoff and return to the game idea by ear.
2. Specify the spoken variety, listener, familiarity, register, pronunciation
   of names and acronyms, and how each thought ends. Check the words against
   the pictured action. Distinguish a question about a shadow from confirmation
   that a check has **already** been assigned.
3. Mark the beats that must land on picture. In this edit they include the cut
   to the board, the visible mouth opening near 29.43 s, the two missing
   reflections, the cast and the saved note. Leave room for the listener to
   react. An acknowledgment can be short without sounding rushed.
4. Keep the working cast and approved lines. Use Sound for each speaker
   separately. Keep delivery notes in the performance description. Send only
   words to be spoken in the timed lines. Describe the unheard partner's
   intention without quoting extra dialogue. Keep original WAVs and their
   matching continuation files private and paired.

## Listen, change one thing, listen again

| Pass | What to do | Evidence to record |
| --- | --- | --- |
| Dry, without captions | Listen through every take. Write what you actually hear, including nonverbal replies. Then compare with the script. | Missing or extra words, a spoken direction, wrong character, abrupt change of voice, unnatural pronunciation. Reject the affected phrase. |
| Paired lines | Play the lead-in, reply and following beat at matched speech levels. Alternate candidate order. | Which version sounds like a response? Listen for a question that should be a confirmation, misplaced emphasis, an artificial pause or a change of mic distance. |
| Repair | Keep the better read. Trim a pause or join on clean handles first. For a clear performance error, direct one focused replacement using the same cast. | Original time, audible issue, one intended change, choice, reason. Keep a clean earlier read if the replacement misses. Flag unresolved errors. |
| Back in scene | Recheck all speaker changes, breaths, tail noises and silence over the unchanged ambience, score and effects. Play with captions off, then on. | Check reactions against the screen, subtitle breaks, action timing and the PM waveform. Record any tradeoffs. |
| Delivery | Refresh the voice envelope from the chosen dry bus. Play the complete web cut at desktop and phone widths. Decode the MP4, check timing against the mix and listen to the encoded result. | Frame count, duration, language, file served, sync checks, remaining uncertainty. Preserve the comparison link. |

When choosing between close readings, check how they sound after the
other speaker's line. If the original works equally well, keep it. Stop
when there is no specific defect left to address within the agreed pass.
Keep the recording verdict separate from the language verdict.

## Use measurement to find listening points

Run [voice-review.py](tools/voice-review.py) with the player's WebVTT and the **dry**
dialogue bus in stereo PCM16 at 48 kHz. The first dry sample in Walk is at
7 s on the film clock. Use `--offset 0` for a full-length bus. Supply a
previous dry bus only when both versions share a clock and the same cues.

```sh
python3 walk/tools/voice-review.py walk/preview/ko.vtt current.wav --previous prior.wav
python3 walk/tools/voice-review.py walk/preview/ko.vtt current.wav --levels
```

Omit `--previous prior.wav` when only one take is available. The second
command prints a JSON array for a 39.5-second dialogue bus that starts at
7.0 seconds and ends at 46.5 seconds. Replace only the corresponding
language in [levels.json](locales/levels.json) after approval. The first
sample is anchored at frame 210. Each sample represents 1,600 stereo
frames. Use the isolated performance so music never animates the PM mark.

The script prints a Markdown listening sheet, rejects malformed and
overlapping Walk cues and checks that the dry bus covers them. For each
caption it measures time before activity, the longest internal quiet gap and
time after activity. The default is a 10 ms stereo RMS window at −42 dBFS.
Use `--db` to explore a quieter recording. A breath can trigger activity,
a consonant can fall below the threshold and a neighboring line can occupy
the edge of a cue. Recheck those spots with sound. A gap by itself says
nothing about whether a performance is convincing.

## Carrying this to another locale

Keep a local script and speaker notes for each spoken variety. Choose a
pronunciation for QA and product names. Two writing systems may share a
recording if vocabulary, accent and timing actually fit. For Arabic, choose
the spoken register separately from the RTL caption layout. Review mixed
script names and punctuation on screen. Keep the same story beats across
languages and let each exchange breathe in its own rhythm.

For unfamiliar languages, capture a first listening impression **before**
reading the intended line, then check meaning, register and audible details
against it. Avoid transferring Korean expectations about final pitch or
pause length to another language. Mark uncertain local usage with a timestamp
and a short question a fluent listener could resolve. Record the review as
an editorial listen unless a native listener has actually reviewed that cut.
Never infer native approval from a successful render or a waveform.
