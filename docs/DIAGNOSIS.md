# Diagnosis mode

Scores a photo of handwriting on a scoring form, says where to start, and compares Quark's scores with a person's. Testing accounts only, at `/diagnosis` (linked from the yellow testing bar). It is not on any plan or public page.

**How it works.** The AI copies the writing as it stands and rates each item, quoting the page. Code (`backend/birdbrains/diagnosis.py`) does the rest: it counts the listed mistakes, drops quotes that aren't on the page, adds up the areas, and picks the starting point and the patterns. Items it can't trust say "Check by hand".

**It describes one page of writing.** It can't identify a learning disability, and nothing in a form or on the page should say it can.

## The form is the process

Everything about a process is in one JSON file. To change the process, change the file, not the code.

| Part | What it holds |
|---|---|
| `areas` | In teaching order, each with its `next_step`. The first area in the lowest band is where to start. |
| `items` | `look_for`, a scale (`levels`), and `method`: `rate` picks a level, `count` counts mistakes and uses `max_percent`. `per: "words"` counts out of the words on the page. |
| `bands` | The percent of points where each band starts. |
| `patterns` | What a mix of bands means, such as low spelling with high ideas. |
| `instructions` | Anything else the reader must know, such as what the student was asked to write. |

Raise `version` whenever a form changes. Agreement with hand scores is worked out separately for each version.

`generic-writing` is a plain starter form written for Quark from general classroom ideas. Nobody's published or private assessment was used for it, and it hasn't been tested against a teacher's scoring.

A form can't yet do timed tasks, different questions by age, scores that depend on other items, or norms. Those need code.

## Adding someone else's private form

Their form must never be in this repository, in chat or in notes.

1. Get the agreement signed first. Check that it allows storing the process in Quark's Google Cloud project and sending it to Google's AI (Vertex AI, Montréal) with each page.
2. Write the form in `backend/diagnosis-forms-private/` (git ignores it). Add `allowed_uids`: the accounts that may see it.
3. From `backend/`: `python -m tools.diagnosis_form check diagnosis-forms-private/<file>.json`
4. Then `python -m tools.diagnosis_form upload diagnosis-forms-private/<file>.json --bucket boson-quark-birdbrains --project boson-quark`

It shows up at once, with no deploy, and only for those accounts. To take it away, delete `diagnosis-forms/<id>.json` from the bucket: its results disappear from the page too, but stay stored until they are deleted.

## Testing against hand scores

Label each page with a number, never a name. Score it in Quark, enter the person's own scores beside each item, and save. "Quark and your scores" then shows how often they match, item by item. Hand scores never change Quark's.

## What is stored

Each check is in the `diagnosischecks` collection, with the writing Quark read. Photos have names blurred and are deleted after 90 days. Deleting a check, or the student, deletes both.
