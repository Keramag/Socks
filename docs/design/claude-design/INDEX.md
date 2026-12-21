# Socks desktop references

| Screen | Spec | Implementation target |
| --- | --- | --- |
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

21 December 2026 · Keramag approved [Rob’s recollection](../briefs/memory.md) and RM1–RM5. Keep Rob Mercer. Soften the room further over 800 ms when Rob corrects himself, then show a hazier hallway. Keep captions sharp. Fade the lake print and cover only Tara’s eyes with an opaque black strip in both views.

21 December 2026 · Keramag approved the [brief](../briefs/desk.md) and both frames in the evidence desk design topic. Keep the view seated, put warm light on the report, and give every object the same hover and keyboard focus treatment. Leave the dim desk visible around upright evidence. Return to the same object on close.
