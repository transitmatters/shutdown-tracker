---
name: MBTA Shutdown Tracker
description: Past, active, and upcoming MBTA shutdowns drawn on each line's strip diagram, by TransitMatters.
colors:
  paper: "#ffffff"
  ink: "#141414"
  mute: "#63625e"
  rule: "#e4e2dd"
  wash: "#f4f3ef"
  good: "#1f7a4d"
  bad: "#b3261e"
  before: "#a8a6a0"
  paper-dark: "#121211"
  ink-dark: "#f2f1ee"
  mute-dark: "#a3a19b"
  rule-dark: "#2e2d2a"
  masthead-rule: "#141414"
  masthead-rule-dark: "#4d4b46"
  wash-dark: "#1c1c1a"
  good-dark: "#5fc08d"
  bad-dark: "#f08a80"
  before-dark: "#77756f"
  line-red: "#da291c"
  line-orange: "#ed8b00"
  line-blue: "#003da5"
  line-green: "#00843d"
  line-cr: "#80276c"
  line-red-dark: "#ef4a3d"
  line-orange-dark: "#f59a1b"
  line-blue-dark: "#5b8be0"
  line-green-dark: "#2fae66"
  line-cr-dark: "#c065ab"
typography:
  display:
    fontFamily: "Schibsted Grotesk, Schibsted Fallback, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.75rem, 1rem + 2.6vw, 2.5rem)"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.035em"
  title:
    fontFamily: "Schibsted Grotesk, Schibsted Fallback, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.75rem, 1.25rem + 1.4vw, 2.125rem)"
    fontWeight: 800
    lineHeight: 1.12
    letterSpacing: "-0.03em"
  figure:
    fontFamily: "Schibsted Grotesk, Schibsted Fallback, ui-sans-serif, system-ui, sans-serif"
    fontSize: "36px"
    fontWeight: 800
    lineHeight: "40px"
    letterSpacing: "-0.03em"
    fontFeature: "tnum"
  section:
    fontFamily: "Schibsted Grotesk, Schibsted Fallback, ui-sans-serif, system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 800
    lineHeight: "28px"
    letterSpacing: "-0.02em"
  lane:
    fontFamily: "Schibsted Grotesk, Schibsted Fallback, ui-sans-serif, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 800
    lineHeight: "26px"
  item:
    fontFamily: "Schibsted Grotesk, Schibsted Fallback, ui-sans-serif, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 700
    lineHeight: "24px"
    fontFeature: "tnum"
  body:
    fontFamily: "Schibsted Grotesk, Schibsted Fallback, ui-sans-serif, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: "25px"
  meta:
    fontFamily: "Schibsted Grotesk, Schibsted Fallback, ui-sans-serif, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: "22px"
  label:
    fontFamily: "Schibsted Grotesk, Schibsted Fallback, ui-sans-serif, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: "18px"
  caption:
    fontFamily: "Schibsted Grotesk, Schibsted Fallback, ui-sans-serif, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: "16px"
rounded:
  cell: "5px"
  panel: "8px"
  field: "10px"
  dialog: "12px"
  pill: "9999px"
spacing:
  gutter: "20px"
  gutter-wide: "56px"
  row: "20px"
  stack: "12px"
  section: "32px"
  max-width: "1440px"
components:
  button-outline:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "40px"
  button-outline-hover:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
  button-solid:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.pill}"
    padding: "10px 16px"
  icon-button:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    size: "40px"
  segmented-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    padding: "6px 16px"
  segmented-unselected-hover:
    backgroundColor: "{colors.wash}"
    textColor: "{colors.ink}"
  chip-filter:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "6px 14px"
  chip-filter-active:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
  status-now:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.pill}"
    padding: "2px 8px"
  input-station:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
    height: "48px"
    padding: "0 14px"
  line-bullet:
    backgroundColor: "{colors.line-red}"
    textColor: "#ffffff"
    rounded: "{rounded.pill}"
    size: "30px"
  line-bullet-orange:
    backgroundColor: "{colors.line-orange}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    size: "30px"
  dialog:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.dialog}"
    padding: "24px"
---

# Design System: MBTA Shutdown Tracker

## Overview

**Creative North Star: "The Strip Map"**

The tracker borrows the above-the-door strip diagram every MBTA rider already reads. Each line is a thick, round-capped stroke in its own MBTA color, stations are small rings, and a shutdown is the same stroke gone dotted and faded between two heavy ink rings. The page around those strips is printed matter: white paper (near-black in dark mode), ink type, warm hairline rules between rows, and a heavy ink rule under the masthead. There are no cards, no tinted panels behind content, and no decorative color. Color on the page means a line.

Density is that of a timetable: one row per line, one row per shutdown, aligned to a few fixed columns (name, strip, dates). Type is a single grotesk (Schibsted Grotesk) carrying ten named roles from the fluid display masthead down to 12px captions, ranked by three weights (800, 700, 400) and by ink versus mute. Dates are bold and tabular because a rider is scanning for them. Interactive elements are ink-outlined pills that fill with ink on hover, the same move everywhere.

Both themes are the same drawing: dark mode swaps paper and ink and lightens each line color just enough that strokes keep 3:1 against the dark ground.

**Key Characteristics:**
- Strip diagrams (horizontal on rows, vertical for station lists) are the signature and the primary visual.
- Line color appears only as line identity: strokes, bullets, filter dots, the month ribbon, chart series.
- Flat ink-on-paper; structure from rules (one 3px masthead rule, 1px row dividers), not boxes.
- One typeface, heavy weights (700 and 800) for anything a rider scans for.
- Ink-outlined pill controls that invert to solid ink on hover or selection.

## Colors

Paper and ink with a warm-grey support set; the only saturated colors are the five MBTA line colors and a muted green/red pair for measured change.

### Primary
- **Ink** (`ink`): text, outlines on every control, the masthead rule (light theme), the strong rings at shutdown ends, selected states (solid ink fill, paper text), the focus outline.

### Line Identity (MBTA)
- **Red Line Red** (`line-red`), **Orange Line Orange** (`line-orange`), **Blue Line Blue** (`line-blue`), **Green Line Green** (`line-green`), **Commuter Rail Purple** (`line-cr`): the stroke of each strip, the fill of each line bullet, the dot in each line filter chip, filled months in the month ribbon, and the "after/during" series in charts. Each has a `-dark` variant for dark mode, lightened to keep 3:1 against `paper-dark`; strokes, dots, ribbon cells, and chart series switch to it. Line bullets are the exception: they keep the official light fills in both themes, because a bullet is a filled sign that must hold contrast for its code, not a stroke on the ground. They are served as `var(--line-*)` from `src/index.css`.

### Neutral
- **Paper** (`paper` / `paper-dark`): the page ground and the fill inside station rings.
- **Mute Stone** (`mute` / `mute-dark`): secondary text, station labels, terminal names, completed-shutdown dates, chart axis text.
- **Warm Rule** (`rule` / `rule-dark`): 1px dividers between rows, unselected chip outlines, link underline at rest.
- **Wash** (`wash` / `wash-dark`): hover fill on segmented buttons and combobox options, empty month cells, the copy-URL field, the chart error panel.
- **Before Grey** (`before` / `before-dark`): the "before" series in comparison charts, so the line color is reserved for the shutdown-affected period.

### Semantic
- **Faster Green** (`good` / `good-dark`) and **Slower Red** (`bad` / `bad-dark`): only on the "Change" stat in shutdown details, always paired with a minus/plus sign and screen-reader text.

### Named Rules
**The Color Means a Line Rule.** A saturated color on the page always identifies an MBTA line, and it always sits next to that line's name. Never use line colors for decoration, emphasis, or status.

**The Ink Does the Talking Rule.** Emphasis, selection, and "Now" status are ink (solid ink fill with paper text), never a brand accent. There is no accent color beyond ink.

## Typography

**Display Font:** Schibsted Grotesk (self-hosted variable woff2, weights 400 to 900; the latin subset is preloaded)
**Body Font:** Schibsted Grotesk
**Fallback:** "Schibsted Fallback", local Arial/Helvetica metric-matched to the grotesk (size-adjust 104.6%, ascent 93.4%, descent 24.7%, line gap 0%) so the swap causes no layout shift; then ui-sans-serif, system-ui
**Label/Mono Font:** none; numbers use tabular figures instead

**Character:** A sturdy newspaper grotesk set tight and heavy at the top, plain at reading sizes. Each size is a role named for its job (`text-display`, `text-title`, `text-section` and so on in `tailwind.config.js`); rank is carried by role size, three weights, and ink versus mute.

### Hierarchy
- **Display** (800, fluid 28px to 40px, line-height 1, -0.035em): the masthead title only.
- **Title** (800, fluid 28px to 34px, line-height 1.12, -0.03em): a shutdown's title on the details view; the "to" between stations drops to mute.
- **Figure** (800, 36px/40px, -0.03em, tabular): before, after, and change values in the details stats.
- **Section** (800, 22px/28px, -0.02em): section headings ("Your station", "Every shutdown"), the today status line, timeline month labels, the dialog title.
- **Lane** (800, 20px/26px): line names beside bullets on home rows; also, at 400 and mute, placeholder states inside a figure slot ("Loading…", "No data").
- **Item** (700, 17px/24px, tabular for dates): row dates and countdowns, row titles, metric tabs, the station search text; the emphasized station on a vertical strip is item at 800.
- **Body** (400, 16px/25px): reasons, dialog copy, empty-state sentences; long text capped at 70ch.
- **Meta** (400, 15px/22px; 700 for controls): secondary lines, dates under titles, station names on vertical strips, nav links (body size from md), pill buttons, chips and segmented controls, stat labels.
- **Label** (400, 13px/18px; 700 for labels that name things): attribution line, notes under stats, data source line, strip closed-end labels (700 ink), status pill (700).
- **Caption** (400, 12px/16px): terminal names under a strip, month names in the ribbon, "N more stops" notes, the "Now" tag and "Today" marker (800, uppercase, wide tracking).

### Named Rules
**The Three Weights Rule.** 800 for display, title, section, lane, figure, and the emphasized station; 700 for items, row dates, labels that name things, controls, and links; 400 for body and meta. No 600.

**The Tabular Figures Rule.** Countdowns and measured values use tabular figures so their columns align. Date ranges do not: this face's tabular set widens the comma, so dates set in proportional figures.

**The Named Roles Rule.** Set text with a role token, never a raw pixel size. The only raw sizes are the line bullet's codes, which belong to the bullet sign (see Components).

**The Even Rag Rule.** Headings (h1 to h4) balance their lines and paragraphs wrap pretty; in dark mode the page opens its letter-spacing by 0.006em so light-on-dark text does not clog.

## Layout

Full-bleed horizontal bands, each with content capped at 1440px and gutters of 20px on mobile and 56px from the md breakpoint (768px). Bands are separated by 1px warm rules that run edge to edge, so the page reads as a ruled ledger.

- **Home rows:** a three-column grid at md (200px name / flexible strip / 300px info; 230px / 1fr / 340px at lg) with 32px column gaps and 20px vertical padding. On mobile the row stacks name, strip, then info.
- **Timeline:** month groups in a 150px sticky month column beside the event list; rows are a 170px date column, bullet, title, and a right-aligned 150px countdown.
- **Details:** three columns at lg (200px vertical strip / chart / 260px stats), two at md (chart / 240px stats), one on mobile with a horizontal strip above the tabs.
- **Rhythm:** 12px stacks inside rows, 20px row padding, 32px between major sections, 40px before the footer.

Breakpoints are Tailwind defaults: 640, 768, 1024, 1280, 1536px.

## Elevation & Depth

Flat. Content sits directly on paper with no shadows and no card surfaces; depth is expressed with rule weight (the one 3px masthead rule, then 1px) and ink versus mute. Shadows exist only on things that float above the page and must separate from it.

### Shadow Vocabulary
- **Dialog lift** (`box-shadow: 0 12px 40px rgba(0,0,0,0.25)`): the calendar subscribe dialog, over a 50% black scrim.
- **Menu lift** (`box-shadow: 0 10px 30px rgba(0,0,0,0.15)`): the station combobox options list.
- **Field halo** (`box-shadow: 0 0 0 4px var(--rule)`): focus-within on the station search field.

### Named Rules
**The Floating Only Rule.** Only overlays (dialogs, menus) cast shadows. Anything that lives in the page flow is flat and ruled.

## Shapes

Two families: pills and circles for anything interactive or diagrammatic, gentle rectangles for fields and panels.

- **Pills** (fully rounded): every button, segmented control, filter chip, and the "Now" status tag. Outlines are 1.5px ink.
- **Circles:** line bullets (24, 30, 36px), station rings (10px with a 2px line-colored border; 16px with a 3px ink border at shutdown ends), filter-chip dots (10px).
- **Round-capped strokes:** strip lines are 8px tall, fully rounded at their ends.
- **Rectangles:** station search field (10px radius, 2px ink border), dialog (12px, 1.5px ink border), error and copy panels (8px), month ribbon cells (5px).
- **Rules:** one 3px rule under the masthead (`masthead-rule`: ink in light, `#4d4b46` in dark so it doesn't glare); a 3px ink underline marks the active nav item or tab; 1px warm rule on top of lists and stat groups and between rows; 2px rule on the left of Commuter Rail route items.

## Components

### Buttons
Ink-outlined pills that invert on hover; the same move for every action.
- **Shape:** pill (9999px), 1.5px ink border.
- **Outline (default):** paper background, ink text in meta at 700, 40px tall, 16px side padding; optional 20px stroke icon on the left (Subscribe).
- **Hover:** background fills with ink, text turns paper, with a colour transition.
- **Solid:** ink fill and paper text, used for the confirming action in a dialog ("Done").
- **Icon button:** 40px circle, same outline and inversion (theme toggle).
- **Focus:** global 2.5px ink outline offset 3px.

### Segmented Controls
- **Style:** one pill with a 1.5px ink border and clipped corners; segments are meta at 700 with 16px side padding.
- **State:** selected segment is solid ink with paper text; unselected segments fill with wash on hover. Used for Upcoming / Past / All and for direction of travel.

### Chips
- **Style:** line filter chips are pills with a 1.5px warm rule border, meta at 700, and a 10px line-color dot before the short line name.
- **State:** hover darkens the border to ink; the active chip is solid ink with paper text (the dot stays line-colored).
- **Status tag:** "Now" is a tiny solid-ink pill (caption, 800, uppercase, wide tracking) beside the date of a shutdown in effect. Status on the details view ("In effect", "Upcoming", "Completed") is an ink-outlined pill in label at 700.

### Filter Drawer (phones)
Below md, the line chips and range control move into a bottom sheet. The page shows one summary line ("Red · Upcoming", line in bold, range in mute) and an outlined "Filters" pill with the adjustments icon. The sheet rises from the bottom (300ms, exponential ease-out; none under reduced motion) over a 50% black scrim: a 16px top radius, a 1.5px ink top edge, a small grab bar, the title in section, then full-width line rows (48px min, bullet, name in item at 700, a check on the active line, 1px rules between), the range control at full width, and a solid ink "Done" pill. It is a dialog: focus stays inside and Escape or the scrim closes it. Choosing a line updates the page behind it and leaves the sheet open.

### Help Popover
"How it's counted": an outlined information-circle icon with the label in meta at 700, mute, turning ink when hovered or open. The panel is 320px (capped to the viewport less 2rem), paper with a 1.5px ink border, 8px radius, and menu lift; text in meta, ink, with the caveat sentence in mute.

### Inputs / Fields
- **Style:** 48px tall, 2px ink border, 10px radius, paper fill, item-size text, magnifier icon on the left; the selected station shows its line bullet inside the field.
- **Focus:** a 4px warm-rule halo around the field (field halo shadow).
- **Options:** a floating list with a 1.5px ink border, 10px radius, and menu lift; each option is bullet, bold station name, and the line name right-aligned in mute; the focused option fills with wash.

### Navigation
- **Masthead:** title in display type; beneath it "by" in label mute followed by the TransitMatters wordmark image (15px tall, linked to transitmatters.org; `Logo_wordmark.png` in light, `TMLogo.png` in dark); a 3px `masthead-rule` under the whole header (ink in light, muted `#4d4b46` in dark). It is the only heavy rule on the site.
- **Primary nav:** "Now" and "Timeline" in meta at 700 (body size from md); each is a 40px-tall flex item so it shares a centre line with the Subscribe and theme buttons; active is ink with a 3px text underline offset 9px (`aria-current="page"`), inactive is mute and turns ink on hover.
- **Tabs (details metrics, timeline views):** the same underline language in item at 700 over a 1px rule. The timeline's summary slot switches Timeline / By year on desktop and Shutdowns / By year on phones; while By year is open, the tab row's right end carries the "How it's counted" help (icon only on narrow phones).
- **Text links:** bold ink with a 2px rule-colored underline that darkens to ink on hover.
- **Footer:** 1px rule above, the note "Dates come from MBTA announcements and are subject to change.", and bold ink links (About, Join, Donate, Source code).

### Strip (signature)
A line's strip diagram drawn horizontally across a row.
- **Stroke:** 8px tall, round-capped, in the line color; small paper-filled rings with a 2px line-colored border mark the terminals.
- **Shutdown span:** the closed segment becomes a dotted run of the line color at 60% opacity (6.4px dots on a 12px pitch) between two strong rings (16px, 3px ink border, paper fill).
- **Completed span (quiet):** the closed segment is drawn solid at 35% opacity instead of dotted.
- **Labels:** closed-end station names above in label at 700, ink (merged into "A – B" when the ends sit close together); terminal names below in caption, mute. Labels anchor left near the start, right near the end, centered between.

### Forked Strip (Green and Red Lines)
On home, the two branched lines fork like a transit map instead of showing one branch: the Green Line's E and D join at Lechmere and split again into B, C, D and E; the Red Line splits after JFK/UMass into Ashmont and Braintree. Branch rows sit 28px apart, spread evenly above and below the trunk so it stays level with the line name, and leave it at 45 degrees. Stroke, dots and rings match the Strip. Every piece a shutdown closes is dotted, on every branch it reaches; only the edges of the closure get a ring and a label. Green branch letters sit in 20px circles (official green, white letter) at both ends. Junction spacing is schematic, with stops even between junctions. Labels carry a 2px paper halo where they pass near a branch.

### Vertical Strip
The same drawing turned on its side for station lists: one row per station (32px step by default, 30 to 40px in details), an 8px stroke, dotted between closed stations (8 by 10px pitch at 60%), 14px rings with a 2.5px line-colored border, and 24px rings with a 4px ink border for your station or a shutdown's ends, labelled in item at 800, ink. Other stations are meta, mute.

### Line Bullet
A filled circle in the official MBTA line color (the light `line-*` values, in both themes) with the two-letter line code (RL, OL, BL, GL, CR) at 800. The code is white on red, blue, green, and Commuter Rail, and ink on orange, so every bullet holds contrast for its code.
- **Sizes:** 24px circle with a 10.5px code (+0.02em tracking), 30px with 11px, 36px with 13px. These code sizes are part of the bullet sign, scaled to its circle, not text roles; they are the one deliberate exception to the Named Roles Rule.
- **Use:** decorative and aria-hidden; it always sits beside the line's name.

### Month Ribbon
Twelve 32px-tall cells with 5px radius in a 4px-gap grid; empty months are wash, months with a shutdown at your station fill with the line color. Month abbreviations sit beneath in caption, mute.

### Yearly Totals (shaded table)
Weekdays and weekends closed per line, per year. Desktop: lines down the side (bullet plus short name), years across in item at 700 with "scheduled" in label, mute, after future years; 4px spacing between cells. Phones: one block per line, years down the left, cells full width. Each cell is a 6px-radius block tinted with its line color via `color-mix`, from 6% up to a 55% cap, proportional to that year's weekdays plus weekends against the busiest cell in the table. It holds two rows, a count in item (800, or 400 for zero) and "weekdays" / "weekends" in label. Text in tinted cells is ink throughout (at least 4.98:1 on every tint, both themes); empty cells have no tint and stay mute. Scheduled years add a 1.5px dashed outline in the line color. Each cell's title states the full count. Weekdays count closed days; a weekend is one Saturday–Sunday, counted once, plus the Friday when a shutdown starts that day and runs into Saturday.

### Stats
A definition list on the right of the details view: 1px rules on top and between, meta labels at 700 in mute, and values in the figure role (placeholder states in lane, mute). The change value is good or bad colored with a sign.

## Do's and Don'ts

### Do:
- **Do** draw a shutdown as a dotted span of its line color between two ink rings, on a horizontal or vertical strip.
- **Do** keep every saturated color tied to an MBTA line and place it beside that line's name.
- **Do** use the dark-mode line variants (`line-*-dark`) whenever dark mode is on, in charts as well as strips.
- **Do** separate content with rules (the one 3px masthead rule, 1px warm rule everywhere else) instead of boxes.
- **Do** make every action an ink-outlined pill that inverts to solid ink on hover or selection.
- **Do** set dates, countdowns, and measured values in bold tabular figures.
- **Do** set text with the named type roles and the three weights (800, 700, 400).
- **Do** keep "by" plus the TransitMatters wordmark image in the masthead and the TransitMatters attribution in the footer, and keep Subscribe and the theme toggle in the masthead on every page.

### Don't:
- **Don't** use line colors for emphasis, status, backgrounds, or decoration.
- **Don't** add cards, tinted panels, or drop shadows to in-flow content; only dialogs and menus float.
- **Don't** introduce a second typeface, a 600 weight, or a brand accent color beyond ink.
- **Don't** communicate a line by color alone; pair every bullet, dot, or stroke with the line name.
- **Don't** convey faster or slower by green and red alone; keep the sign and the screen-reader text.
