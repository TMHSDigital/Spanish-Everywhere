# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Adult self-learners, mostly English speakers, studying Spanish on their own, from beginner (A1) to advanced (C2). They use it on desktop and on their phone, in short sessions between other things.

## Product Purpose

A free site for learning Spanish at every CEFR level, plus the everyday words that change from country to country. Success means a learner works through lessons, practises with flashcards, comes back to the words they missed, and learns which Spanish is spoken where.

## Positioning

Two things carry equal weight:

- **The Spanish of 21 countries.** Regional variety is taught, not hidden: vos and vosotros, words that change by country, pronunciation by region, and slang by country.
- **Free and honest.** No accounts, ads, streaks or paywalls. Every slang entry cites a published source and shows whether a native speaker has reviewed it. Corrections go through GitHub.

## Operating Context

- Lessons have vocabulary tables, examples and "Check yourself" exercises.
- Flashcards cover one lesson, a whole level, or a review deck of the words you missed.
- Slang can be browsed by country, and each word has its own page.
- Progress is kept only in localStorage and can be forgotten from the About page.
- Listen buttons use the browser's speech synthesis.

## Capabilities and Constraints

- A static site on GitHub Pages: plain HTML, CSS and JavaScript, no framework and no build-time bundler. `npm run build` copies `site/` and bundles `content/` into `_site/data/`.
- No third-party requests: no CDNs, analytics or cookies. Fonts may be self-hosted (files committed to the repo).
- Content is JSON in `content/`, validated by `scripts/validate.mjs`.
- The code is MIT and the content is CC BY-SA 4.0.

## Brand Commitments

- The name is "Spanish Everywhere".
- Credit goes to TMHSDigital only.
- The voice is plain, direct and honest about limits.

## Evidence on Hand

- 23 lessons (A1 to C2) and 24 slang entries across 21 countries, in `content/`.
- No native-speaker reviews yet (0 of 24).
- No testimonials, user numbers or teacher endorsements exist; do not invent any.

## Product Principles

1. Show where Spanish is spoken, not just what it means.
2. Claim only what exists. The content and level labels must match what is actually there.
3. Respect the learner: no dark patterns, no gamified pressure, and privacy by default.
4. A short session should always end with progress: one lesson, one deck, one word learned.

## Accessibility & Inclusion

Keep the current baseline: `lang="es"` on Spanish text, focus management on route change, labelled forms, live-region feedback, and light and dark themes. Target WCAG 2.2 AA.
