# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary (confirmed by Maalik, 2026-12-19): parents and students together.

- **Students** (K-12) with a marked test, quiz or homework page who want to know which step went wrong and what to practise.
- **Parents** who want a clear picture of where their child is struggling and what to do next.

Secondary: teachers who want class-wide patterns and to import work students already hand in.

## Product Purpose

Quark keeps a student's schoolwork in one binder per subject, from grade to grade, with unlimited saving. When they ask, it checks a page line by line, sorts each mistake into one of six pillars, shows which mistakes keep coming up across the binder, and builds practice from them. Success means the student can find any past page and understands their mistakes.

## Positioning

"The binder that builds itself. The solver that shows its work." (Main pitch, Maalik, 2026-12-25; "binders that grow with you" is now a supporting line.) By itself, Quark reads a page sent for a check, works out its subject, names it by topic, solves each question, finds the mistake, files the page, counts repeats and, for math, writes a worksheet overnight. The student can pick the subject instead, or change it afterwards; work saved without a check is not read, so its binder is picked by hand. It solves questions the student has tried, never a blank page; textbook help is hints only; essays get what a strong answer needs, never a written one. Saving is unlimited on every plan and kept until deleted; only AI homework checks are limited. What sets it apart from plain storage is the check: it finds where the working broke and separates a slip from a real gap.

## Operating Context

- Starts from a phone photo, a QR hand-off from a computer, or a file upload.
- Students share a link code; parents enter it to follow along.
- Google Classroom import is in beta. Canvas and Brightspace are marked coming soon on the site.
- The How it works page explains the three steps, then shows the real student dashboard and the parent view with sample data. It needs no account and saves nothing.

## Capabilities and Constraints

- Math, the sciences (biology, chemistry, physics, Earth science), English, and history/geography/civics are graded from kindergarten to Grade 12. Math has been tested the longest; say the others are newer. Practice worksheets and the level forecast are math only.
- Six pillars: Concepts, Strategy & Setup, Procedure, Calculation & Recall, Communication, Test Habits. Pipeline codes: CON, STR, PRC, FAC, COM, TST.
- Next.js 15 static export, React 19, Tailwind CSS 3, Python API.
- `app/boson.css` is generated from the shared Boson kit; shared-shell changes belong in the kit.
- Results are automatic and can be wrong; the site says so.
- Live prices (Stripe, checked 2026-12-28): Premium $15 and Max $29 a month, CAD. The old Pro plan at $10 is now Premium.
- The Chrome extension is not released (pull request 23), so the site does not list it.

## Brand Commitments

- Name: Quark, "Quark by Boson". The older name BirdBrains stays only in internal identifiers.
- Canadian spelling (practise as a verb, metres).
- Public pages have their own look (see DESIGN.md); signed-in pages still share the Boson typefaces and shell with Boson, Axiomatics and Planck.

## Evidence on Hand

- The real dashboards with sample data on `/how-it-works` (student, parent) and `/demo` (also teacher and reports).
- Worked sample diagnoses in the home page preview.
- No testimonials, usage numbers, school logos or outcome data are on file. Do not invent any.

## Product Principles

1. Explain the mistake before offering practice.
2. Never let a slip look like a real gap.
3. Say plainly what is live and what is still coming.
4. Let people try it before asking for an account.
5. Collect as little about a child as possible, and say what is kept.

## Accessibility & Inclusion

Target: WCAG 2.1 level AA (stated in `lib/faq.ts`; no formal audit yet). Known gap: rendered math is not read out well by screen readers.
