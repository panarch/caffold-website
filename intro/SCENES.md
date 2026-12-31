# Scene guide

The [cue sheet](film-locales/cues.csv) uses **30 fps** throughout. Each
heading gives a start time and a half-open frame range. Frame 0 opens the
film and frame 3509 is the last image. A cue can cross a chapter boundary.
Quoted lines identify text on the screen. The mix has no spoken narration.

The board is the main view for 1,389 frames (46.3 seconds), followed later
by a 102-frame wide hold. It stays visible under the closing question and
answer. [Board coordinates](film-locales/board.ts) are CSS pixels relative
to the top center of the first **In review** card. The [timeline](film-locales/timeline.ts)
also uses this coordinate system when it points to a card. These are
the measured poses for the pinned product. The close views follow card
centers. The final wide shot uses one fixed framing for all languages.

| Camera destination | English (x, y) | Arabic (x, y) | Scale | Arrival frame |
| --- | ---: | ---: | ---: | ---: |
| Weekly check | −1273, 241 | 1273, 221 | 0.86 | 0 |
| Homepage | −813.5, −576.5 | 813.5, −576.5 | 1.20 | 688 |
| Preview | −709.5, −528.5 | 709.5, −528.5 | 0.87 | 1080 |
| Studio | 665, −528.5 | −665, −528.5 | 0.87 | 1189 |
| Review and release | 558, 206 | −558, 206 | 1.16 | 1897 |
| Whole project | 275, 240 | −275, 240 | 0.38 | 3165 |

## 01 · Schedule · 00:00.0 · [0, 360)

Frame **Weekly check** and **Review findings** on opposite sides of the
indigo **Agent checks** box. Only the seven checks belong inside it.
“On schedule.” appears while two nearby jobs finish. The Monday schedule
fires at frame 78. Follow the actual board connections out to seven CLI
checks. The first Task row opens at frame 151, then one every seven
frames through the Goose model list check at 193.

Build watch owns the weekly check and the report. Keep its name in
place as **Summarize results** appears below it. The seven checks in
between show just the individual Tasks.

The results arrive out of order. Six pass, including Goose. The Grok
release comparison is the one change that needs review. The
report starts at 223 while checks are still running. A viewer who
cannot read the card titles should still see one request fan out and
gather into one report.

## 02 · Agents · 00:12.0 · [360, 552)

The navigator shows Calendar and three workspaces. The six Caffold Bots
share one board. The Orchard OSS and Personal groups stay in the background.

“Agents talk to each other.” Keep the whole desktop still. 🚦 Build watch
sends “One change needs review.” to 📋 Caffold PM. Move the text between
its measured positions over frames 443–464. Change the selected bot and
header together at the midpoint. Leave the bubbles in their native
conversations. In Arabic the handoff arrow and names reverse.

## 03 · Parallel · 00:18.4 · [552, 744)

Return to the same report. It becomes **Reported** at 563–576. The
camera leaves the opening group at 587 and reaches the homepage area
at 688. “Work in parallel.” ties the two groups together. The click
on **Build the homepage** at 728 leads directly into the product.

## 04 · Issue · 00:24.8 · [744, 840)

Keep **Caffold PM** visible as the assigned Bot in the issue details.
Select the linked **Homepage layout**
Task. Mark the actual link text and click at 803–818. The Task opens at
819. Its panel, composer and progress indicator carry across the next
boundary. At 839 and 840 the same background should be visible.

## 05 · Worktrees · 00:28.0 · [840, 1080)

“Isolated worktrees.” Hold the application at the same size. Open
**Working Tree** at 909 and show `src/Homepage.tsx` on the homepage
branch. Return to the list, choose **Translate the homepage** at 987
and open its changes at 1022. The file is now `locales/de.json`.
The actual Task list gives way to the file list. The same repository
contains two independent sets of changes. Caffold PM requested the layout.
The Translation desk requested the translation shown on the adjacent card.

## 06 · Studio · 00:36.0 · [1080, 1200)

Return to the homepage at a wider scale. The card gains a preview at
1089–1101. Pan horizontally at that scale from 1104 to 1189. Keep the
mobile proposals beside the studio. The shot list leads into a two-row
sequence of shots, then four parallel finishing jobs. The next stop is
the brief those teams share.

## 07 · Notes · 00:40.0 · [1200, 1464)

“Shared notes.” Begin in the Notes tree with the selected navigation
item visible. Open **Website requirements** and use the side-by-side
command to choose **Mobile QA report**. From frame 1403 the tree is
gone and the two documents share the viewport.

Caffold PM wrote the requirements and Mobile QA wrote the report.
Visitors should see the video without scrolling. At 390 pixels the play
button falls below the fold. Let the viewer make that comparison. Save
the actual A/B images for the Task conversation.

## 08 · Keyboard · 00:48.8 · [1464, 1776)

“Keyboard first.” Start with a clean Working Tree. **F** at 1532 reveals
all Action Hints in place. Hold for 64 frames before narrowing attention
to **E** beside `hero.pdf`. Wait on that target at 1622–1652. **E** opens
the design brief at 1653. The poster should be recognizable when the two
layouts appear later. Scroll through 28 captured positions at 1728–1755.

## 09 · Review · 00:59.2 · [1776, 2070)

Both proposals become ready. Move from the studio at 1821 and settle on
**In review**, **Shipped** and **Watching** by 1897. Keep Release in view.
**Video captions** moves from the second row into Shipped at 1918–1970.
Watch its neighbors close the gap and open a space. In Arabic, the
review column is on the right, Shipped is in the middle and Watching
is on the left. Both transfers travel left.

**Choose a mobile layout** stays put and gains **Needs decision** at
1997–2012. The music falls silent at 2040 (68 seconds). Hold that question
through the cut to the phone.

## 10 · Devices · 01:09.0 · [2070, 2484)

One alert at 2091 (69.7 seconds) asks “Which layout do you prefer?”
Open the Task on the musical return at 2130. Both designs show the
video on the first screen. A shortens the introduction. B preserves
the copy and puts it below the video.

“Let’s go with the second one.” Send at 2247. Lock the delivered line
at its measured center and size from 2282 through 2318 inclusive.
Only the delivered message crosses devices. Keep drafts and scroll
positions local. The tablet reveals the same Task. “I’ll move the intro
below the video.” appears at 2350 and work starts at 2386. “Any device.”
lands after the reply.

## 11 · Code · 01:22.8 · [2484, 2742)

The Working Tree now places `ProductVideo` before `Intro`. Follow
**Go to definition** at 2534 into `ProductVideo.tsx` at 2589. Leave
the declaration and surrounding lines readable. Pull back at 2627–2676
to reveal the phone. “Even on your phone.” comes after the viewer has
already followed the code.

## 12 · Ship · 01:31.4 · [2742, 3165)

Return to the three columns at exactly the scale and center used in
Review. Verify B, approve the preview at 2802 and publish at 2825.
**Choose a mobile layout** makes the crossing into Shipped at 2902–2962.
It follows the path established by **Video captions**.

Delivery and link checks start at 2970 and 3011. **Homepage uptime**
shows **Launch check** and **Next morning**. The launch check starts at
3050 and the next appointment stays visible. Schedule execution is
compressed for the film. The final pullback begins at 3086 as the
strings open up.

## 13 · Overview · 01:45.5 · [3165, 3267)

Hold the entire board for 3.4 seconds without text or camera motion.
Leave the smaller jobs running. Give the viewer time to find both the
fan of checks and the three columns on the same board.

## 14 · Question · 01:48.9 · [3267, 3402)

“Who keeps this board up to date?” Leave the project visible. At 3348
answer “Your agents do.” The answer continues through frame 3407 as the
signature begins.

## 15 · Caffold · 01:53.4 · [3402, 3510)

Carry the board dots into the closing background. Center the visible
ink of the mark and wordmark together, with a 48-pixel gap. The logo
stays left-to-right in every locale. “Turn your AI agents into a team.”
appears at 3414. Hold through the music tail and the last frame.
