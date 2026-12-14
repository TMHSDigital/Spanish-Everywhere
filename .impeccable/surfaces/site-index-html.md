---
version: 1
slug: "site-index-html"
primary_target: "site/index.html"
related_targets: ["site/app.js","site/styles.css"]
---

# Surface brief: Spanish Everywhere app (all routes)

Scope: the whole hash-routed app (home, levels, level, lesson, practice decks, review, words by country, word page, about). Mode: Operate (learners complete lessons and decks). Code-led.

Audience and job: adult self-learners in short sessions, desktop and phone. They need to know where they are, what's next, and how long it takes.

Constraints: static, no framework; fonts self-hosted, no third-party requests; keep a11y baseline (lang="es", focus management, live regions); light and dark.

## Direction contract

THESIS: Levels are metro lines and lessons are stations. You always know where you are and what's next. This refuses the category default of a grid of same-size course cards with a progress ring.

OWN-WORLD: Enamel-signage white ground (dark: night-platform near-black) with ink #1d1d1b. Six line colours carry the levels: A1 red, A2 amber, B1 green, B2 blue, C1 purple, C2 grey. Line badges are pill tags, stations are thick-ringed roundels, and rules are heavy 4px ink. Alegreya Sans (self-hosted) is the one voice: 900 for display, italic for Spanish.

STORY: The learner sees their network, sees the station they're at, takes the "next stop", and practises on a deck drawn as a line of stations. Slang words carry country roundels.

FIRST VIEWPORT: Home has a 4px-ruled top bar. The left two-thirds holds the six level lines drawn as a diagram, with lesson stations labelled, visited stations filled and the current one ringed. The right column has a Next stop panel (lesson title, Spanish subtitle, Continue button with its card count), the trip so far, and Words by country.

FORM: Metro diagram (Madrid, CDMX, Santiago, Buenos Aires). My top pick, chosen over the dealt Linguistic Atlas; seed b814df9e. Signature move: progress drawn as a line of stations (network, level page, lesson header, flashcard deck).

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
