---
name: Spanish Everywhere
description: Spanish at every level, drawn as a metro network. Levels are lines, lessons are stops.
colors:
  ground: "#ffffff"
  panel: "#f1f1ee"
  ink: "#1d1d1b"
  muted: "#55554f"
  rule: "#1d1d1b"
  hair: "#d8d8d2"
  right: "#00804f"
  wrong: "#c8102e"
  warn: "#8a5a00"
  line-a1: "#c8102e"
  line-a2: "#b57700"
  line-b1: "#00804f"
  line-b2: "#0067c0"
  line-c1: "#7a2d8c"
  line-c2: "#5f6368"
  on-line: "#ffffff"
  on-line-a2: "#1d1d1b"
  night-ground: "#121211"
  night-panel: "#1e1e1c"
  night-ink: "#f2f2ee"
  night-muted: "#b4b4ac"
  night-hair: "#3a3a36"
  night-right: "#4cc38a"
  night-wrong: "#ff6b7a"
  night-warn: "#f2b84b"
  night-line-a1: "#ef4155"
  night-line-a2: "#f5b02a"
  night-line-b1: "#2fb57a"
  night-line-b2: "#4a9bf0"
  night-line-c1: "#b773cb"
  night-line-c2: "#a3a7ad"
  night-on-line: "#121211"
typography:
  display:
    fontFamily: "Alegreya Sans, system-ui, sans-serif"
    fontSize: "clamp(2.25rem, 5vw, 3.75rem)"
    fontWeight: 900
    lineHeight: 1.1
    letterSpacing: "-0.015em"
  headline:
    fontFamily: "Alegreya Sans, system-ui, sans-serif"
    fontSize: "clamp(1.5rem, 2.6vw, 2rem)"
    fontWeight: 900
    lineHeight: 1.1
    letterSpacing: "-0.015em"
  title:
    fontFamily: "Alegreya Sans, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.25
  lede:
    fontFamily: "Alegreya Sans, system-ui, sans-serif"
    fontSize: "clamp(1.2rem, 2vw, 1.4rem)"
    fontWeight: 400
    lineHeight: 1.55
  body:
    fontFamily: "Alegreya Sans, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.55
    fontFeature: "lnum, tnum"
  label:
    fontFamily: "Alegreya Sans, system-ui, sans-serif"
    fontSize: "0.95rem"
    fontWeight: 700
    lineHeight: 1.2
  badge:
    fontFamily: "Alegreya Sans, system-ui, sans-serif"
    fontSize: "1.15rem"
    fontWeight: 900
    letterSpacing: "0.02em"
  flashcard:
    fontFamily: "Alegreya Sans, system-ui, sans-serif"
    fontSize: "clamp(2rem, 6vw, 3.25rem)"
    fontWeight: 900
    lineHeight: 1.1
    letterSpacing: "-0.015em"
rounded:
  key: "6px"
  field: "10px"
  board: "14px"
  card: "20px"
  pill: "999px"
  roundel: "50%"
spacing:
  xs: "0.25rem"
  sm: "0.5rem"
  md: "0.75rem"
  base: "1rem"
  lg: "1.25rem"
  xl: "2rem"
  2xl: "3rem"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.ground}"
typography: "{typography.label}"
rounded: "{rounded.pill}"
  padding: "0.45rem 1.35rem"
  height: "2.9rem"
  button-line:
  backgroundColor: "{colors.line-a1}"
  textColor: "{colors.on-line}"
rounded: "{rounded.pill}"
  padding: "0.45rem 1.35rem"
  height: "2.9rem"
  button-secondary:
  backgroundColor: "transparent"
  textColor: "{colors.ink}"
rounded: "{rounded.pill}"
  padding: "0.45rem 1.35rem"
  height: "2.9rem"
  button-secondary-hover:
  backgroundColor: "{colors.panel}"
  badge-line:
  backgroundColor: "{colors.line-a1}"
  textColor: "{colors.on-line}"
typography: "{typography.badge}"
rounded: "{rounded.pill}"
  padding: "0 0.7rem"
  height: "2.25rem"
  badge-line-a2:
  backgroundColor: "{colors.line-a2}"
  textColor: "{colors.on-line-a2}"
  stop:
  backgroundColor: "{colors.ground}"
rounded: "{rounded.roundel}"
  size: "1.9rem"
  stop-done:
  backgroundColor: "{colors.line-a1}"
  station-chip:
  backgroundColor: "{colors.ground}"
  textColor: "{colors.ink}"
rounded: "{rounded.pill}"
  padding: "0.2rem 0.8rem 0.2rem 0.25rem"
  height: "2.6rem"
  station-chip-current:
  backgroundColor: "{colors.ink}"
  textColor: "{colors.ground}"
  option-chip:
  backgroundColor: "{colors.ground}"
  textColor: "{colors.ink}"
rounded: "{rounded.pill}"
  padding: "0.3rem 1rem 0.3rem 0.7rem"
  height: "2.75rem"
  option-chip-checked:
  backgroundColor: "{colors.panel}"
  input-text:
  backgroundColor: "{colors.ground}"
  textColor: "{colors.ink}"
rounded: "{rounded.field}"
  padding: "0.35rem 0.9rem"
  height: "2.75rem"
  next-stop-board:
  backgroundColor: "{colors.ground}"
rounded: "{rounded.board}"
  padding: "1.25rem"
  exercise-card:
  backgroundColor: "{colors.ground}"
rounded: "{rounded.board}"
  padding: "1rem 1.25rem 1.1rem"
  flashcard:
  backgroundColor: "{colors.ground}"
  textColor: "{colors.ink}"
typography: "{typography.flashcard}"
rounded: "{rounded.card}"
  padding: "clamp(2rem, 6vw, 3.5rem) 1.5rem"
---

# Design System: Spanish Everywhere

## Overview

**Creative North Star: "The Metro Line"**

Levels are metro lines and lessons are stops. Every place in the app answers the same three questions a station sign answers: which line am I on, which stop am I at, and what is next. Progress is drawn as a line of stations on the start page, the level page, the lesson header and the flashcard deck, in place of course cards and progress rings.

The material is enamel signage: a plain white ground (night-platform near-black in dark mode), near-black ink, heavy ink rules, and six saturated line colours that each belong to one CEFR level. Shapes come from transit maps: pill badges for line names, thick-ringed roundels for stops, a 0.5rem track joining them. Surfaces are flat. Depth comes from borders and filled versus open shapes, never from shadows.

One typeface, Alegreya Sans, self-hosted, does all the work. Black (900) weight is for display and line badges, bold (700) for labels and controls, regular (400) for reading. Italic is reserved for Spanish text. Density is moderate: generous type, tight lists separated by 2px hairlines.

**Key Characteristics:**

- Six line colours, one per level, scoped by a line class on any element.
- Stops: open ring is ahead, filled is done, ink-haloed is where you are.
- Heavy 4px rules mark sections; 3px ink frames mark things you act on; 2px hairlines separate list rows.
- Flat surfaces, pill and roundel shapes, no drop shadows.
- One family, three weights, italic only for Spanish.
- Light and dark themes from the same tokens; all motion scales to zero under reduced motion.

## Colors

A neutral signage ground and ink, carrying six transit-line colours that each mean one level, plus three feedback colours.

### Primary

- **Ink** (#1d1d1b): text, rules, primary buttons, focus rings, the halo around the current stop, country code roundels. Outside a level's context the line colour falls back to ink.

### Line colours (one per level)

- **Line Red, A1** (#c8102e): the Beginner line. Also the brand mark's roundel.
- **Line Amber, A2** (#b57700): the Elementary line. The only line whose filled badge and line button take ink text instead of white.
- **Line Green, B1** (#00804f): the Intermediate line.
- **Line Blue, B2** (#0067c0): the Upper intermediate line.
- **Line Purple, C1** (#7a2d8c): the Advanced line.
- **Line Grey, C2** (#5f6368): the Proficient line.

In dark mode each line lightens (for example A1 to #ef4155, B2 to #4a9bf0) and text on a filled line becomes the night ground (#121211).

### Feedback

- **Right Green** (#00804f): correct answers, reviewed and practised tags, the reviewed status dot. Feedback rows tint it to 12% on the ground.
- **Wrong Red** (#c8102e): wrong answers, tinted to 10%.
- **Caution Amber-Brown** (#8a5a00): accent warnings, unreviewed tags and vulgarity cautions, tinted to 12%.

### Neutral

- **Signage White** (#ffffff): page ground; also the inside of an open stop.
- **Platform Grey** (#f1f1ee): hover fill for secondary buttons and the checked exercise option.
- **Faded Ink** (#55554f): secondary text, ledes, counts, hints.
- **Hairline** (#d8d8d2): 2px list dividers, chip and field borders at rest.
- **Night Ground** (#121211) and **Night Panel** (#1e1e1c): the dark-mode equivalents, with Night Ink (#f2f2ee) for text and rules.

### Named Rules

**The One Line, One Level Rule.** A line colour appears only where it stands for its level: track, stop ring, badge, line button, the lesson's section rule, the flashcard's top band. It is never decoration, and never the colour of body or score text (line colours are tuned for 3:1 as graphics, not 4.5:1 as text; A2 amber is 3.75:1 on white). Set it with the level's line class; anything with no level stays ink.

**The Ink Default Rule.** Primary actions with no level context are ink-filled pills. A line-filled button appears only inside a level, where its colour tells you which line it belongs to.

## Typography

**Display Font:** Alegreya Sans (with system-ui, sans-serif)
**Body Font:** Alegreya Sans
**Label Font:** Alegreya Sans

**Character:** A humanist sans with calligraphic roots. At 900 it reads like station lettering; at 400 it stays warm for long reading. Self-hosted in four files (400, 400 italic, 700, 900), OFL licensed; the 900 weight is preloaded.

### Hierarchy

- **Display** (900, clamp(2.25rem, 5vw, 3.75rem), 1.1, -0.015em): page titles. On the start page capped at 18ch.
- **Headline** (900, clamp(1.5rem, 2.6vw, 2rem), 1.1): section headings. Inside a lesson each sits under a 4px rule in the line colour.
- **Title** (700, 1.25rem, 1.25): stop names in a level's route, h3s. The next-stop title steps up to 900 at 1.6rem.
- **Lede** (400, clamp(1.2rem, 2vw, 1.4rem)): the intro paragraph under a title, in Faded Ink.
- **Body** (400, 1.125rem, 1.55; 1.0625rem under 40rem): reading text, capped at 68ch. Lining tabular numerals throughout.
- **Label** (700, 0.95rem): breadcrumbs, lesson length, "Stop 5 of 5", region names, chips. Table column heads use 900 at 0.85rem with 0.04em tracking.
- **Badge** (900, 1.15rem, 0.02em; 1.5rem on the large badge): line names such as A1.
- **Flashcard** (900, clamp(2rem, 6vw, 3.25rem)): the card front, centred, max 22ch.

### Named Rules

**The Italic Means Spanish Rule.** Italic is applied by `lang="es"` and nowhere else. Never italicise English for emphasis; controls inside Spanish text (listen buttons, tags) reset to upright.

**The One Voice Rule.** One family, three weights. Do not add a second typeface or load fonts from a third party.

## Layout

Content sits in a centred column, max 74rem, with side padding clamp(1rem, 4vw, 3rem). The top bar is at least 4.25rem tall over a 4px ink rule; the footer sits under the same rule. Main content has top padding clamp(1.5rem, 4vw, 3rem).

The start page is a grid: intro across the top, then the network (flexible) beside a 21rem trip column (Next stop board and trip stats), then Words by country as a full-width band. Gaps are 2rem by 3.5rem. Under 60rem it stacks: intro, trip, network, band.

The network is one row per level: a 3.25rem badge column, a 9.5rem name column, then the strip of stops. On the start page stops share one spacing (one seventh of the row) so every line starts at the left, as on a real line diagram. The current line gets 6.5rem of headroom for stop names tilted at -38 degrees. Under 40rem the strip wraps below the name, tilted names are hidden, and a plain "next stop" line of text appears under the strip instead.

A level page draws the line vertically: a 2.5rem stop column with the track running down, stop titles beside it, max 48rem. Lesson sections cap at 52rem; the flashcard deck at 44rem.

Spacing is set in rem directly, not through custom properties. The recurring steps are 0.25, 0.5, 0.75, 1, 1.25, 2 and 3rem. Breakpoints: 40rem (phone) and 60rem (start-page stack).

## Elevation & Depth

The system is flat. There are no drop shadows. Depth and state come from border weight, filled versus open shapes, and the Platform Grey hover fill. The only box-shadows are rings: the current stop gets a ground-coloured gap and then an ink halo (`0 0 0 0.3rem` ground, `0 0 0 0.55rem` ink; 0.2rem and 0.38rem on the deck track), and an empty country code gets an inset 2px hairline ring.

### Named Rules

**The Ink Frame, No Shadow Rule.** To lift something, frame it in 3px ink; never shadow it.

**The Three Weights of Line Rule.** 4px for section and page rules, 3px for framed objects you act on (buttons, the next-stop board, the flashcard, table head rules), 2px for list hairlines and chip, field and option borders.

## Shapes

Two shapes come from the transit map and recur everywhere: the pill (999px) for line badges, buttons, chips, tags and listen buttons, and the roundel (50%) for stops, status dots and country codes. Stops are 1.9rem with a 0.4rem ring in the line colour; the track joining them is 0.5rem thick.

Containers use softer, small radii: 14px for the next-stop board and exercise fieldsets, 10px for text fields, feedback rows, notices and cautions, 20px for the flashcard, 6px for keyboard keys. Focus outlines are 3px ink, offset 3px, with a 4px radius.

## Components

### Buttons

Solid, pill-shaped and heavy-bordered, like a station's push button.

- **Shape:** fully rounded pill (999px), at least 2.9rem tall, 3px border.
- **Primary:** ink fill, ground text, bold label, padding 0.45rem 1.35rem.
- **Line:** inside a level, fill and border take the line colour; text is white, or ink on A2.
- **Secondary:** transparent with a 3px ink border and ink text; hover fills Platform Grey.
- **Hover / Active:** lifts 1px on hover and drops 1px on press, 160ms on the shared ease. Disabled is 40% opacity with no movement.
- **Listen:** a small pill (2rem tall, 0.85rem bold) with a 2px hairline border and a masked speaker icon; the border turns ink on hover.

### Chips

- **Country station:** pill with a 2px hairline border, a 2rem ink roundel holding the two-letter country code, the country name in bold and a muted count. Hover turns the border ink. The current country inverts to an ink fill with a ground-coloured roundel. A country with no words shows an empty ring for its code.
- **Exercise option:** pill label, 2.75rem tall, 2px hairline border, with a native radio tinted ink. Hover turns the border ink; checked adds Platform Grey fill.
- **Tag:** small upright pill, 0.8rem bold, 2px border in its own text colour (Right Green, Caution Amber-Brown).

### Cards / Containers

- **Next-stop board:** 3px ink frame, 14px radius, 1.25rem padding, on the page ground. Holds the line badge, lesson title, Spanish subtitle, length and a line button.
- **Exercise:** fieldset with a 2px hairline border, 14px radius; the legend is numbered by a muted counter.
- **Flashcard:** 3px ink frame, 20px radius, a 0.6rem band of the line colour across the top. The answer appears under a 3px line-coloured rule with a 380ms reveal (fade, clip from the top, 0.5rem drop).
- **Shadow Strategy:** none; see Elevation & Depth.

### Inputs / Fields

- **Style:** 2px hairline border, 10px radius, ground background, 2.75rem tall, padding 0.35rem 0.9rem. The caret takes the line colour.
- **Focus:** border turns ink; no glow.
- **Feedback:** a 10px-radius row with a masked icon, bold text in Right Green, Wrong Red or Caution Amber-Brown over a 10 to 12% tint of the same colour.

### Navigation

Bold labels in the top bar, no underline. Each link carries a 4px bottom border that is transparent at rest, Hairline on hover and ink on the current page. The brand is 900 weight at 1.4rem beside a 30px roundel mark crossed by an ink bar.

### Line strip (signature)

A horizontal row of stops joined by the line colour; each stop draws the track segment to its left. Open ring means ahead, filled means done, ink-haloed means current. Stops scale to 1.15 on hover (200ms). The same strip appears in the network, the lesson header (with "Stop n of m") and, as the deck track, above the flashcards, where a pill fill grows along the track (300ms) and the current dot scales to 1.25.

### Line badge

A pill in the line colour holding the level code in 900 weight: 2.25rem tall at 1.15rem, or 3rem tall at 1.5rem for the large badge.

## Do's and Don'ts

### Do:

- **Do** draw progress as a line of stations: open ahead, filled done, ink-haloed current.
- **Do** set the level's line class on the nearest container and let the track, stops, badge and buttons inherit the line colour.
- **Do** use ink text on an A2 amber fill and white on every other line fill.
- **Do** separate sections with 4px ink rules and list rows with 2px hairlines.
- **Do** mark Spanish with `lang="es"` so it sets in italic.
- **Do** multiply every duration by the motion factor so reduced motion turns it to zero; use the shared ease cubic-bezier(0.16, 1, 0.3, 1).

### Don't:

- **Don't** lay out courses as a grid of same-size cards with a progress ring; this system exists to replace that.
- **Don't** use a line colour for anything that is not its level.
- **Don't** add drop shadows; frame in ink instead.
- **Don't** add a second typeface or load fonts or icons from a third party.
- **Don't** italicise English text for emphasis.
