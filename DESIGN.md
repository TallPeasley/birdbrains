---
name: Quark public site
description: Neat homework on squared paper, with the mistake circled in red pencil.
colors:
  ink: "#14233f"
  ink-soft: "#43506a"
  ink-hover: "#26406f"
  edge: "#14233f33"
  white: "#ffffff"
  red-pencil: "#b92c19"
  highlighter: "#ffe066"
  paper-blue: "#e2edfa"
  paper-blue-grid: "#a9c7ea"
  paper-blue-grid-fine: "#cbddf2"
  paper-peach: "#fde6d3"
  paper-peach-grid: "#eebd95"
  paper-peach-grid-fine: "#f6d4b8"
  paper-yellow: "#fbefb5"
  paper-yellow-grid: "#dfc766"
  paper-yellow-grid-fine: "#eedd92"
  paper-green: "#dff0d8"
  paper-green-grid: "#a6cc99"
  paper-green-grid-fine: "#c6dfbd"
  paper-pink: "#f9dfe1"
  paper-pink-grid: "#e6acb2"
  paper-pink-grid-fine: "#f0c9cd"
  paper-teal: "#d8efec"
  paper-teal-grid: "#98cbc5"
  paper-teal-grid-fine: "#bbded9"
typography:
  display:
    fontFamily: "Hanken Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(min(2.75rem, 12.5vw), 7.4vw, 6rem)"
    fontWeight: 800
    lineHeight: 0.95
    letterSpacing: "-0.04em"
  headline:
    fontFamily: "Hanken Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(min(2.1rem, 10vw), 4.6vw, 3.75rem)"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.035em"
  title:
    fontFamily: "Hanken Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(min(1.3rem, 8vw), 2vw, 1.6rem)"
    fontWeight: 800
    lineHeight: 1.2
    letterSpacing: "-0.015em"
  lede:
    fontFamily: "Hanken Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.15rem, 1.7vw, 1.4rem)"
    fontWeight: 450
    lineHeight: 1.5
  body:
    fontFamily: "Hanken Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 450
    lineHeight: 1.6
  label:
    fontFamily: "Hanken Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 700
    lineHeight: 1.6
  handwriting:
    fontFamily: "Kalam, Hanken Grotesk, cursive"
    fontSize: "clamp(1.35rem, 2.5vw, 2.1rem)"
    fontWeight: 400
    lineHeight: 1.35
    letterSpacing: "0"
rounded:
  none: "0"
  field: "0.375rem"
  button: "0.5rem"
spacing:
  gutter: "clamp(1.25rem, 5vw, 4.5rem)"
  section: "clamp(4rem, 9vw, 8rem)"
  sheet: "clamp(1.25rem, 3vw, 2.5rem)"
  row: "1.25rem"
  grid-square: "24px"
  grid-block: "120px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.white}"
    rounded: "{rounded.button}"
    padding: "0.7rem 1.6rem"
    height: "3.25rem"
  button-primary-hover:
    backgroundColor: "{colors.ink-hover}"
    textColor: "{colors.white}"
  button-line:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.button}"
    padding: "0.7rem 1.6rem"
    height: "3.25rem"
  button-line-hover:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.white}"
  sheet:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "{spacing.sheet}"
  input:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
    height: "3rem"
  mark-real-gap:
    backgroundColor: "{colors.highlighter}"
    textColor: "{colors.ink}"
    padding: "0 0.2em"
  tag:
    textColor: "{colors.ink}"
    typography: "{typography.label}"
---

# Design System: Quark public site

## Overview

**Creative North Star: "The Marked Homework Page"**

The public site looks like neat homework on squared paper. The working is handwritten in dark ink. One line is circled in red pencil, with a short note beside it. Headlines are large, heavy and plain.

Colour comes from the paper, not from decoration. Each page has one paper colour. White carries the long text. Lists are ruled rows, like lines on a page. Samples sit on loose white sheets.

**Scope.** This system covers the whole site. The nine public pages are: Home, How it works, Demo, Subjects, Families, Schools, Plans, Privacy and Questions. It also covers the 404 page and the cookie question. Signed-in pages (`app/(app)`, class `.qs-app`) share the header, footer, colours and type. The styles live in `app/site.css`, scoped to `.qs`, `.qs-app` and `.qs-cookie`. Shared parts live in `components/site/`.

**Plan tags.** Every panel that shows a feature carries `TierTag` (`components/billing/PlanGate.tsx`): a padlock and the plan name. Open padlock on a solid tag means the panel is open to you; closed padlock on a dashed tag means it needs that plan. Free is white, Premium blue, Max plum. The plan comes from `lib/plans.ts`, never typed by hand. Account settings are not features and carry no tag.

**Signed-in pages.** White sheets on coloured paper: blue for students and shared pages, yellow for parents, green for teachers, matching the public page written for each. Tailwind’s slate and indigo are remapped to ink and blue paper in `tailwind.config.ts`, and the shared Boson tokens are set in `app/globals.css`, so older components follow. Labels are not uppercase and are not pills. The student dashboard is one screen with folder tabs: Home, Upload, Binders, Practice and Quirks. Home leads with the student’s binders, then a squared-paper upload sheet, and fits the window on a computer; the tab and the open upload are in the address (`/student?tab=results&upload=…`), so Back and links work. There is one binder per subject, in that subject’s paper colour, with a two-ring spine and a white label; an empty one is dashed. An open binder shows mistakes that repeat across its pages, each linked to those pages, then checked work, worksheets and slides. A finished upload opens straight on its diagnosis in its binder, with the page beside what was found. Practice shows today’s worksheet, drawn as a sheet of squared paper with its title in handwriting. The six kinds of mistake have their own colours in `lib/pillars.ts`.

**Key Characteristics:**
- Squared paper in six colours, behind headlines and working.
- Dark ink for text, buttons, rules and the footer.
- One red pencil, for a mistake and its note.
- Print in Hanken Grotesk. Handwriting in Kalam.
- Ruled rows for lists. White sheets for samples.

## Colors

Six pale papers, one dark ink, one red pencil and one highlighter.

### Primary
- **Ink** (#14233f): Text, filled buttons, 2px rules, the focus ring and the footer. At least 12:1 on every paper and on white.
- **Ink Hover** (#26406f): The hover fill of a filled button. Nothing else.

### Secondary
- **Red Pencil** (#b92c19): The ring, the arrow and the note on a mistake. Also feedback that names a mistake. At least 4.8:1 on every paper.

### Tertiary
- **Highlighter** (#ffe066): "Real gap", and the one column to look at in the sample class table. Text on it stays ink. It also colours the browser's own text selection.

### Neutral
- **White** (#ffffff): Plain paper behind long text, and the loose sheets.
- **Soft Ink** (#43506a): Quiet text, such as feature descriptions, subject names not selected, and form field borders. At least 6.4:1 on every paper.
- **Edge** (#14233f33): Thin lines between rows and table cells.

### The papers

Each paper has a fill and two grid lines: one for the 120px blocks and a finer one for the 24px squares.

| Paper | Fill | Block line | Fine line | Subject | Page |
|---|---|---|---|---|---|
| Blue | #e2edfa | #a9c7ea | #cbddf2 | Math | Home, How it works, Subjects, 404 |
| Peach | #fde6d3 | #eebd95 | #f6d4b8 | Chemistry | Plans |
| Yellow | #fbefb5 | #dfc766 | #eedd92 | Physics | Families |
| Green | #dff0d8 | #a6cc99 | #c6dfbd | Biology | Schools |
| Pink | #f9dfe1 | #e6acb2 | #f0c9cd | History | Questions |
| Teal | #d8efec | #98cbc5 | #bbded9 | English | Privacy |

Papers have two jobs.

1. **One per subject.** This applies to the binders on Home and everything that changes with them, and to the Subjects page.
2. **One per page.** The page colour fills the header, the page head and any tinted section. The map is `PAPER` in `components/site/SiteShell.tsx`. A page that is not in the map is blue.

On Home, every tinted section down to the grades table takes the colour of the open binder. The questions section keeps the pink of the Questions page, and the closing section is blue.

In code the papers are named by subject, through `data-paper`. `data-paper="physics"` on Families just means yellow.

On Home the header follows the open binder.

### Named Rules

**The Red Pencil Rule.** Red marks a mistake and its note. It is never used for buttons, headings, prices, warnings or decoration.

**The Highlighter Rule.** Highlighter marks "Real gap" and the one column to look at in the sample class table. "Slip" gets a dotted underline, so a slip never looks like a real gap.

**The Two Jobs Rule.** A paper colour means a subject or a page. Do not pick one because it looks nice.

## Typography

**Display and Body Font:** Hanken Grotesk, with ui-sans-serif, system-ui, sans-serif
**Handwriting Font:** Kalam, with Hanken Grotesk, cursive

Hanken Grotesk is the print. It is heavy and tight in headings, and plain in text. Kalam is the pencil. It sets the working apart from the page around it.

Both fonts are open licence and self-hosted in `public/fonts`. Hanken Grotesk is a variable font covering weights 400 to 800. Kalam is 400 only. Pages make no request to a font service.

### Hierarchy
- **Display** (800, clamp(min(2.75rem, 12.5vw), 7.4vw, 6rem), 0.95): Page titles and a few big section headings. Class `qs-h1`. The Home title stops at 5rem so the binders, the sample and the button share the first screen.
- **Headline** (800, clamp(min(2.1rem, 10vw), 4.6vw, 3.75rem), 1): Section headings. Class `qs-h2`.
- **Title** (800, clamp(min(1.3rem, 8vw), 2vw, 1.6rem), 1.2): Row and sheet headings. Class `qs-h3`.
- **Lede** (450, clamp(1.15rem, 1.7vw, 1.4rem), 1.5): The short text under a heading. At most 38rem wide. Class `qs-lede`.
- **Body** (450, 1.125rem, 1.6): Everything else. At most 42rem wide with `qs-body`.
- **Label** (700, 1rem): Plan names and statuses in plain words. Class `qs-tag`. Sentence case, with no box around it.
- **Handwriting** (400, 1.35): Class `qs-hand`. Working runs from 1.35rem to 2.1rem. The two large examples on Home go up to 5rem.

The `Hand` component prints raised and lowered characters. Write `x^2` or `H_2` in the text.

The single largest word is "Math" on the Subjects page, up to 15rem. It is a one-off.

### Named Rules

**The Handwriting Rule.** Kalam is only for things a person wrote: working, a marker's note, a teacher's comment, a name on a page. Headings, buttons, labels and site copy are always Hanken Grotesk.

## Layout

Content sits in a wrap up to 84rem wide. The side gutter is clamp(1.25rem, 5vw, 4.5rem). Sections have clamp(4rem, 9vw, 8rem) above and below.

- **Full-width bands.** Papers run edge to edge. Only the content is held in the wrap. White and tinted bands break up the page.
- **Split.** From 64rem, a heading sits on the left and content on the right, in a 5 to 7 ratio. The even split is half and half. Below 64rem it is one column.
- **Page head.** Inner pages open with a title, a lede and up to three actions on squared paper, closed by a 2px ink line. How it works has a shorter head, with the lede beside the title.
- **Closing pad.** Inner pages end on squared paper with one heading, one button and up to two links.
- **Upload choice.** The Upload tab starts with two ink-ruled buttons, Check my work and Just save it (`.qs-choice`). Saving is plain (`.qs-save`): files, binder, name, how long to keep it, and whether to blur names (on by default; the student can turn it off without a parent, Maalik 2026-12-25). A saved page (`.qs-saved`) says it is not checked. Copy says "AI checks" for what is limited and "save" for what is not; never "uploads left".
- **Binders on Home.** At the top of Home, under one line of instruction (`components/site/HeroBinder.tsx`). Six ring binders stand on the ink line: a board in the subject’s darker colour, a crease at the spine and a white label with the subject’s name. Opening one widens it, moves the spine in and swings the cover open to the left, where it stands. Inside are three metal rings and a page with scribbled lines, then “Looks for” and what Quark mainly looks for (`looksFor` in `lib/homeSubjects.ts`). From 64rem the page runs into the pad below. On hover a closed binder rises and its cover opens a little. Below 64rem they are a grid of three by two, and the open one stays the same size.
- **Binders in the dashboard** (`components/student/Binders.tsx`). On the shelf each has a spine with a finger hole; the spine is wider the more pages it holds. Open, it is two boards with a ring plate between them: what keeps coming up on the inside cover, the pages on the rings, and up to three sheet edges showing under them. Taken off the shelf, its cover swings over once (1s). Below 64rem the rings run down the left side.
- **The rings** (`components/student/Rings.tsx`) only open when a page goes in or comes out: they part, the page slides on or off, and they snap shut (2.1s). In: saving, and once beside a new diagnosis. Out: downloading a copy, and deleting. A line of text always says what happened, so nothing depends on the motion. Metal grey is used only here. With reduced motion there is no cover, page or ring movement.
- **Grade level.** Four joined squares (K–3, 4–6, 7–8, 9–12) at the top of the pad; the chosen one is filled with ink. It changes the question and every example on the page, and it stays put when the binder changes. From 64rem it sits on the question’s line, at the right edge. The ink highlight slides to the new level and stretches on the way. The old working fades out before the new one fades in, the paper colour fades across, and the headline and button stay where they are. With reduced motion everything changes at once.

The main breakpoint is 64rem. The header folds into a menu and the hero arrow disappears below it. Smaller changes happen at 48rem, 26rem and 23rem. Tailwind's `sm` (640px) and `md` (768px) handle small grids.

On phones the hero puts the button above the supporting text.

### Named Rules

**The Squared Paper Rule.** Squared paper is for headlines and working. Long text goes on white or plain tinted paper. Short text on squared paper gets a clear patch, so no grid line runs through the words (`qs-clear`, or a `qs-lede` inside `qs-pad`).

## Elevation & Depth

The site is flat. Depth comes from paper colour and ink rules. The one lifted thing is a loose sheet lying on a paper.

### Shadow Vocabulary
- **Loose sheet** (`box-shadow: 0 1px 1px #14233f1f, 0 18px 30px -18px #14233f59`): White sample sheets and the forms placed on paper.

Buttons, rows, the header and the cookie bar have no shadow.

### Motion

Motion is short and has one main job: show the subjects, then the headline.

**The subject cycle.** On a first visit, the hero starts on math and shows each of the six subjects for 0.9 seconds: math, chemistry, physics, biology, history, English. The paper changes colour with each one and the red ring draws itself. The pad then returns to math, and the headline and supporting text appear. "Try the sample" is visible and works the whole time.

The cycle is skipped when:
- The visitor taps, clicks, presses a key, scrolls the wheel or swipes. It jumps straight to the end.
- It has already been seen in this browser tab session (`qs-intro-seen` in session storage).
- The visitor has asked for reduced motion.
- The page is already scrolled more than 40px.

Clicking a binder ends the cycle, opens that binder and changes the examples on the rest of the page. Each exercise starts fresh. The content is in `lib/homeSubjects.ts` and `lib/home/`, one set per subject and grade level. History and English samples are paragraphs, essays and grammar. The binders carry no status labels. The cycle never repeats on its own. The headline is in the page for screen readers from the start. If the script never runs, CSS shows the headline after 9 seconds. With JavaScript turned off it shows at once.

Other motion:
- Ring draw: 0.42s, cubic-bezier(.2, .8, .2, 1).
- Headline reveal: 0.9s, cubic-bezier(.16, 1, .3, 1), with a 0.5s fade.
- Paper colour change: 0.35s in the hero and header.
- Button colour: 0.18s.
- Student and parent views on How it works: they sit side by side and roll across in 0.55s, with the underline sliding along. The new view starts at its top, and nothing moves up or down on the way.

With reduced motion, all of these finish at once.

## Shapes

Paper has square corners. Sheets, bands and the forms inside sheets have no radius. Controls are slightly rounded: buttons 0.5rem, fields and tappable lines 0.375rem. There are no pills.

Rules do most of the structure. A 2px ink line opens a list, closes a page head and frames a button. A 1px edge line separates rows.

Hand-drawn shapes are inline SVG with 2.5 to 3.5 wide round-ended strokes: the ring and the arrow. The ring stretches to fit its line and keeps an even stroke.

**Pictures.** No photos or other raster images ship in the content of the public pages. Squared paper is CSS. Marks and the logo are SVG. The link preview picture is generated at build time from `app/opengraph-image.tsx` (1200 by 630). Browser and home screen icons are small PNG files in `public/icons`.

## Components

### Buttons
Solid, dark and plain.
- **Shape:** Gently rounded (0.5rem), 2px ink border, at least 3.25rem tall. The header and cookie bar use a smaller size, at least 2.75rem tall.
- **Primary:** Ink fill, white 700 text at 1.125rem, 0.7rem 1.6rem padding.
- **Line:** Clear fill, ink text and border. Hover fills it with ink and turns the text white.
- **States:** Primary hover is Ink Hover (#26406f). Pressed moves down 1px. Disabled is 55% opacity. Focus is a 3px ink outline with a 3px gap.

### Text links
Bold with a 2px underline (`qs-link`). Used beside a button as the quieter choice. In the footer, links are white and underline on hover.

### Ruled rows
The default way to list things (`qs-rows`). A 2px ink line on top, then a 1px edge line under each row, with 1.25rem above and below. Use rows, not cards.

### Loose sheet
A white sheet for a sample, a worksheet, a table or a form (`qs-sheet`). Square corners, the loose sheet shadow, and clamp(1.25rem, 3vw, 2.5rem) padding. Place it on a paper colour, not on white. Samples are labelled as samples.

### Red pencil ring (signature)
`Ring` in `components/site/Hand.tsx` circles one mistake. In the hero, an arrow points to a two-line red note: what went wrong, then the fix or the idea behind it, in words that fit that one problem (no stock phrase). Below 64rem the arrow goes and the note drops under the line. A hidden "Mistake:" label tells screen readers what the ring means.

### Real gap and Slip
"Real gap" has a highlighter stroke behind it (`qs-mark`). "Slip" has a 2px dotted underline (`qs-slip`). The word is always there, so colour is never the only signal.

### Subject picker
On the Subjects page, a row of plain words used as real tabs with arrow keys. The selected one is ink with a 3px underline. Picking a subject changes the paper.

### Find the mistake
Four handwritten lines, each a button at least 3rem tall. Hover turns the line white. The right pick gets the red ring and a red note. A wrong pick gets a calm ink reply and no red.

### Sample class table
A ruled table on a loose sheet. One column is highlighted from its heading to its total. Counts above 2 are extra bold. Handwritten notes under the table say what to do next. On narrow screens the column names stand on end.

### Plan switch
Joined radio buttons in a 2px ink frame. The selected plan is filled with ink. Each is at least 44px tall.

### Fold-open questions
Native `details` rows with a 700 question at 1.25rem. A plus sign on the right becomes a minus when open.

### Fields
White, ink text, 0.375rem corners, at least 3rem tall. The worksheet blank has a 2px ink border. Form fields have a 2px soft ink border. `qs-forms` restyles forms shared with the signed-in app, so use it on any shared form placed on a public page.

### Navigation
- **Header:** On the page's paper, closed by a 2px ink line. The logo is on the left. Links are 600 at 1.0625rem, with a 2px underline for hover and the current page.
- **One header:** `SiteHeader` is the same on every page, public, signed-in and demo. It says “Quark” without “by Boson”, which stays in the footer. The Dashboard button is filled in while you are on a dashboard page. It is also the way to log in, so there is no separate button: `/dashboard` sends a signed-in visitor to their own dashboard and shows everyone else two buttons, Log in and Sign up (`components/AccountCard.tsx`). The one you press slides down to become its form’s own button while the fields fade in above it, and Back runs it the other way; with reduced motion the form just appears. “Forgot password?” swaps the form for one email field in the same card; the answer is the same whether or not the address has an account. `/signup` opens straight on the sign-up form, for links from other pages. The filled button is Log in where this browser has had an account, Sign up elsewhere. Sign-up asks for role, name, email and password. Grade and area are asked once, before a student’s first upload (`components/account/UploadDoor.tsx`). Subject is never asked.
- **Dashboard bar:** Dashboard pages have a white bar under the header (`components/AppBar.tsx`): Overview, Reports, Teacher, Account, then the Student / Parent switch. The current page has a 4px ink underline.
- **Demo dashboard:** `/demo` shows the real dashboards with sample data to anyone. Links between dashboards stay on the page.
- **Below 64rem:** Links move into a panel under the header, opened by a Menu button that reads Close when open. Escape closes it.
- **Footer:** Ink background with white text.
- **Jump bar:** Questions and How it works have a white bar that stays at the top. On Questions it sticks from 640px. On How it works it holds the Student view / Parent view switch, full width on phones. There is no plan switch: the sample shows everything, and each panel carries its plan tag (see Plan tags).

### Cookie question
A white bar along the bottom with a 2px ink line on top, and two buttons of equal size. On the home page on phones it waits for the first scroll, so it does not cover "Try the sample".

## Do's and Don'ts

### Do:
- **Do** use ruled rows for lists and loose sheets for samples.
- **Do** label every sample as a sample, and say that practice worksheets are math only.
- **Do** give text on squared paper a clear patch.
- **Do** set the page's paper in `PAPER` in `components/site/SiteShell.tsx` when you add a public page.
- **Do** keep "Try the sample" visible and working while the subjects cycle.
- **Do** pair colour with words, such as "Mistake:", "Real gap" and "Slip".
- **Do** keep controls at least 2.75rem tall.

### Don't:
- **Don't** use red pencil (#b92c19) for anything but a mistake and its note.
- **Don't** use highlighter (#ffe066) for anything but "Real gap" and the one column to look at.
- **Don't** set headings, buttons or site copy in Kalam.
- **Don't** put long text on squared paper.
- **Don't** put plan names or statuses in pills or capitals.
- **Don't** load fonts from another site. Add files to `public/fonts`.
- **Don't** restyle signed-in pages with `.qs` one piece at a time. They follow later, together.
