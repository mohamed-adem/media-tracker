---
name: Media Tracker
description: One library for movies, shows, games and books, color-coded by type
colors:
  ground: "#eef1f5"
  surface: "#ffffff"
  sunken: "#e2e7ee"
  line: "#d0d7e1"
  control: "#7d8797"
  ink: "#10141c"
  ink-2: "#434b59"
  ink-3: "#596273"
  movie: "#ff9446"
  movie-done: "#f0701e"
  show: "#2b4fd8"
  show-done: "#1d37a0"
  game: "#0c7c55"
  game-done: "#075a3d"
  book: "#c52a50"
  book-done: "#9a1838"
  danger: "#b3152f"
  danger-soft: "#fbe3e7"
typography:
  display:
    fontFamily: "Cabin, Gill Sans, Segoe UI, system-ui, sans-serif"
    fontSize: "4.5rem"
    fontWeight: 700
    lineHeight: 1.02
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Cabin, Gill Sans, Segoe UI, system-ui, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Cabin, Gill Sans, Segoe UI, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Cabin, Gill Sans, Segoe UI, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.45
rounded:
  sm: "4px"
  md: "6px"
  panel: "10px"
  sheet: "14px"
spacing:
  card-gap: "16px"
  section: "40px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.surface}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.ink-2}"
  button-on-ink:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    height: "44px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    height: "44px"
  panel:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.panel}"
---

# Design System: Media Tracker

## Overview
**Creative North Star: "The Color-Coded Paperbacks"**

Each media type owns one flat ink, the way a paperback series colors its spines. A title's color says what it is, and a darker tone of the same ink fills its band or panel by exactly the progress made. Everything else stays quiet: cool light ground, white surfaces, near-black ink, one typeface.

The app is a tool people open for a few seconds, so state comes before decoration. The dark poster wall and the cream editorial page were both rejected.

**Key Characteristics:**
- Four type inks, used only for type and progress
- Covers at 2:3, always beside or under a colored title field
- Ink for every action, focus ring and badge
- Flat surfaces separated by tone, not shadow

## Colors
Four saturated flat inks on a cool, quiet ground.

### Primary
- **Show blue** (#2b4fd8, done #1d37a0), **Movie orange** (#ff9446, done #f0701e), **Game green** (#0c7c55, done #075a3d), **Book red** (#c52a50, done #9a1838). Title fields, type tags, type filters. Apply with `kind-SHOW` and the like, which set `--kind`, `--kind-done` and `--on-kind`.

### Neutral
- **Ground** (#eef1f5) behind everything, **Surface** (#ffffff) for panels and the header, **Sunken** (#e2e7ee) for hover and skeletons.
- **Ink** (#10141c) for text and actions, **Ink 2** (#434b59) for supporting text, **Ink 3** (#596273) for dates and placeholders.
- **Control** (#7d8797) for input borders, **Line** (#d0d7e1) for dividers. **Danger** (#b3152f) is for errors and removal, as text only.

### Named Rules
**The One Meaning Rule.** Blue, orange, green and red mean show, movie, game and book. Never use them for buttons, focus, badges or decoration.

**The Honest Fill Rule.** The darker tone appears only as progress, at the exact share done. Unknown totals leave the field unfilled.

**The Ink on Orange Rule.** Movie orange carries ink text. The other three inks carry white.

## Typography
**All roles:** Cabin 400 to 700, self-hosted in `frontend/src/app/fonts`. A humanist sans with enough character for large titles and clear small text.

### Hierarchy
- **Display** (700, 2.5rem to 4.5rem): landing and title-page headings.
- **Headline** (700, 1.75rem, `.heading`): page and section headings.
- **Title** (700, 1.25rem, `.subheading`): sheets and smaller sections.
- **Body** (400, 1rem, 1.45): up to 65ch. Numbers that change use tabular figures.

## Layout
Content is at most 1440px wide, with 16px side padding on phones, 24px from 640px and 48px from 1024px. Cards run 2, 3, 4, then 5 across (640, 768, 1280px). From 1280px the library keeps friends' reviews in a 23rem right column. Below that they sit between the in-progress panels and the library. Below 1024px the four main links move to a fixed bottom bar.

## Elevation & Depth
Flat. Tone separates surfaces. The one shadow (`0 12px 32px rgb(16 20 28 / 0.18)`) is for menus and search results that float over content.

## Shapes
Panels and cards 10px, controls 6px, tags 4px, sheets 14px on their top corners. Avatars and the active bottom-bar marker are round.

## Components
- **Buttons:** 44px high. Ink filled for the main action, outlined for the second, quiet text for the rest, white when placed on a type color. Disabled at half opacity.
- **Now panel** (signature, `NowPanel.tsx`): cover left, type field right, filled by progress, with one-tap controls. Shows name the season, add one episode and offer the next season at the end. Books read "Page 212 of 688" and games "18 hours played", both updated with a typed number. Games stay unfilled unless they have a goal. Movies count nothing: they are started, then finished.
- **Library card** (`LibraryCard.tsx`): 60px title field, cover, then rating or status and Edit.
- **Type tag** (`KindTag.tsx`): type and year in words on the type's ink.
- **Tabs:** a 3px underline marks the current link or filter.
- **Sheet** (`Sheet.tsx`): all adding and editing. Keeps focus inside, closes with Escape, returns focus to its opener.
- **Inputs:** 1.5px border, always with a label. The focus ring is 3px ink.
- **Motion:** 150ms for color, 320ms for sheets, 600ms for the progress fill, all easing out. Reduced motion stops the fill and fades the sheet.

## Do's and Don'ts
### Do:
- **Do** put the type color on the title field and keep the cover beside or below it.
- **Do** name the type in words wherever its color appears alone, so color is never the only signal.
- **Do** keep touch targets at least 44px high.
- **Do** open editing in the sheet: from the bottom on phones, from the right from 768px.

### Don't:
- **Don't** tint, blend or fade the four inks.
- **Don't** add labels above headings, icon glyphs from fonts or emoji. Icons are 2px stroke SVGs in `Icon.tsx`.
- **Don't** put a card inside a card.
- **Don't** animate page load. Motion marks a state change only.
