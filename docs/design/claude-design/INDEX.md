# Socks desktop references

| Screen | Spec | Implementation target |
| --- | --- | --- |
| [EB1 · Compare accounts](EB1.png) | [Board](screens-board.html#EB1) | public/desk.js and public/desk.css (socks-njm.4) |
| [EB2 · Move and annotate](EB2.png) | [Neighbor card](screens-board.html#EB2) | public/desk.js and public/desk.css (socks-njm.2) |
| [ED1 · Seated desk](ED1.png) | [Desk](screens-desk.html#ED1) | public/index.html · evidence selection (socks-c5l.2) |
| [ED2 · Inspection](ED2.png) | [Inspection](screens-desk.html#ED2) | public/index.html · selected evidence (socks-c5l.2) |
| [RM1 · First glimpse](RM1.png) | [Recollection](screens-memory.html#RM1) | public/desk.js and public/desk.css (socks-c5l.4) |
| [RM2 · Rob corrects himself](RM2.png) | [Recollection](screens-memory.html#RM2) | public/desk.js and public/desk.css (socks-c5l.4) |
| [RM3 · Empty hallway](RM3.png) | [Recollection](screens-memory.html#RM3) | public/desk.js and public/desk.css (socks-c5l.4) |
| [RM4 · Desk print](RM4.png) | [Recollection](screens-memory.html#RM4) | public/desk.css · desk (socks-c5l.4) |
| [RM5 · Upright print](RM5.png) | [Recollection](screens-memory.html#RM5) | public/desk.css · inspection (socks-c5l.4) |

Open screens-desk.html locally to view both frames. The shared scene, photo, report, clipping and inspection styles live in components.css. Frames show composition and reading scale. Artwork and fictional copy are illustrative.

The memory, lake and print styles in components.css use the game artwork. RM4 and RM5 isolate the photo treatment. Keep the existing controls and text.

## Decisions

27 December 2026 · MegaTorg approved the [board](../briefs/board.md) and EB1–EB2. The .board component in components.css groups linked excerpts by headline and stacks them on phones. Pin either account, replace the other and return from the transcript without losing the comparison. Move a neighbor among four judgments or Unsorted. Keep the full note as typed until cleared or a new game starts. Any two remain eligible.

21 December 2026 · Keramag approved [Rob’s recollection](../briefs/memory.md) and RM1–RM5. Keep Rob Mercer. Soften the room further over 800 ms when Rob corrects himself, then show a hazier hallway. Keep captions sharp. Fade the lake print and cover only Tara’s eyes with an opaque black strip in both views.

21 December 2026 · Keramag approved the [brief](../briefs/desk.md) and both frames in the evidence desk design topic. Keep the view seated, put warm light on the report, and give every object the same hover and keyboard focus treatment. Leave the dim desk visible around upright evidence. Return to the same object on close.
