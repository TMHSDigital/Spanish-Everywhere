---
target: "whole site: look and content"
total_score: 24
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 4
target_identity: "file:E:\\Spanish-Everywhere\\site\\index.html"
target_fingerprint: "sha256:a5faf98dc5adddbad116c8220148dbcdcee98b915f8aa312a9c480041736ea5c"
target_path: "E:\\Spanish-Everywhere\\site\\index.html"
timestamp: 2026-12-14T03-33-44Z
slug: site-index-html
---
# Critique: Spanish Everywhere (site/index.html, all routes)

Method: dual-agent (A: design review, B: detector + browser) plus a separate content review.

## Design Health Score: 24/40 (Acceptable)

| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | Visibility of system status | 2 | Deck progress is a muted line below the buttons; no running exercise score; no per-level progress |
| 2 | Match with the real world | 3 | Plain copy; mixed British/US spelling (Practise/Practice) |
| 3 | User control and freedom | 3 | Previous, restart, forget progress all exist; no exit from a deck |
| 4 | Consistency and standards | 2 | Orange h2s look like links; "5 lessons" looks like a second link; three button styles |
| 5 | Error prevention | 3 | Empty-submit guard, accent-tolerant checking |
| 6 | Recognition over recall | 2 | Exercises sit below all the vocab tables; no slang index |
| 7 | Flexibility and efficiency | 1 | No flashcard shortcuts, no "continue", no next-lesson link |
| 8 | Aesthetic and minimalist design | 2 | Flat; slang cards repeat the same three boilerplate lines 24 times |
| 9 | Error recovery | 3 | Feedback explains why; wrong-answer brown barely differs from body text |
| 10 | Help and documentation | 3 | Good About page; no first-run guidance |

## Design specificity
Generic template: system-ui only, one 52rem column, one orange accent doing link/heading/button/border, four component types. No Spanish word on the home page; slang-by-country has no sense of place. Detector: side-tab (.notice, styles.css:144), cream-palette (body). Lighthouse a11y 100; CLS 0.625 on lesson route (desktop).

## Priority issues
1. [P1] Content is thin and mislevelled: A1-A2 lack ser/estar (A1), gustar, irregular preterites, present perfect, tener/ir/hacer, question words, time; numbers-0-10, greetings, ser-vs-estar have no exercises; C1/C2 lessons are B2 material; C2 repeats A2 ser/estar. levels.json promises content that does not exist.
2. [P1] No visual identity: add a display face, a typographic treatment for Spanish text, a second colour role, a home hero with a real phrase.
3. [P1] Slang section: 12.5k px wall of identical cards on mobile, "Awaiting review" on 24/24; data contradicts its own DAMER sources (chunche missing vulgar warning; chamba lacks PE/CO/VE; chévere lacks EC/NI; tinto lacks VE; guagua regional qualifiers; cuate SV unsupported; luca CO).
4. [P1] Flashcards under-deliver: small static card, progress text below, no shortcuts, no reveal motion, flat end state.
5. [P2] Home has no start path; the only coloured block is a caveat; Listen uses es-ES for lessons regardless of region.

## Persona red flags
- Jordan: no "Start here"; "Practise all A1 words (102)" is the level page's primary button, before lesson 1.
- Casey: Listen pills 50x24px; slang filters scroll away; mid-deck progress lost.
- Sam: default focus ring weak on cream; flash card aria-live re-announces each render, counter outside it.

## Minor observations
- Practised tag jammed against titles (app.js:318-320); 50/50 table split; negative-margin subtitle; secondary buttons vanish in dark mode; loading/error states bare.
- Exercise answers too strict: cafe "querría", comparisons "más joven".
- ser-vs-estar omits event location (la fiesta es en...); se-passive "Se alquilan" filed under impersonal; pronunciation j claim ignores Andalusia/Canaries.

## Questions
- If slang-by-country is the reason the site exists, why does nothing look like a country?
- What should a learner feel on the 20th "Got it"?
- Is "Awaiting review" x24 building trust or announcing unverified content?
