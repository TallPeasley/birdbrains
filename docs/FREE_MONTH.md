# Free months from social posts

A code turns on Premium for 30 days. No card, nothing charged, one per account, and it ends by itself.
Rules: `backend/birdbrains/offers.py`. Page: `/free-month`. Codes: `backend/tools/free_month.py`.

| Where | Address to give out | Code |
|---|---|---|
| Instagram | quark.study/ig | IGFREE |
| TikTok | quark.study/tt | TTFREE |
| YouTube | quark.study/yt | YTFREE |

The addresses are redirects in `firebase.json`. Each one tags the visit, so clicks and sign-ups show per app in
Planck's growth dashboard. `free_month.py list` shows used, still running and now paying, per code.

## The link for your profile

Put these in the bio. Each opens `/links`, a page of buttons: a free month while that app's code works, a free account
always, then the sample binders, how it works, parents, teachers, plans and questions.

| Profile | Link |
|---|---|
| Instagram | https://quark.study/links/ig |
| TikTok | https://quark.study/links/tt |
| YouTube | https://quark.study/links/yt |

The buttons are in `components/site/BioLinks.tsx`. When a code runs out, the free-month button goes away by itself.

## Keep the offer open to everyone

Never make the free month depend on a comment, like, follow or share. Meta's spam rules ban offering something of value
for engagement, and making people engage before they get what was promised. YouTube bans rewards for likes, views and
subscribers. So put the address in the post itself, and treat a comment as someone asking for the link.
(Read 2026-12-30: transparency.meta.com/policies/community-standards/spam, support.google.com/youtube/answer/2801973
and /3399767.)

## Say it in the post

> Free month of Quark Premium: quark.study/ig. No card, it ends by itself. First 100 people. Can't find it? Ask in the comments and we'll send it.

Change the ending of the address for each app. On Instagram say "link in bio", because links in captions can't be tapped.

## Reply to a comment

- **Instagram, public:** Sent you the link! It's also in our bio.
- **Instagram, message:** Hi! Here's your free month of Quark Premium: https://quark.study/ig. No card, and it ends by itself after 30 days. Under 13? Ask a parent to sign up and add you.
- **TikTok, public:** Go to quark.study/tt for your free month. No card needed. (Links in TikTok messages can't be tapped, so a short address people can type works better.)
- **YouTube, public:** Your free month is at quark.study/yt. No card, ends by itself. (YouTube has no messages. Pin one comment with the address too.)
- **When a code runs out:** The free months are all taken for now, but Free gives you 10 homework checks a month: quark.study

Send one message per person, and only to people who asked. Meta's tools allow one private reply per comment, within 7 days.

## One link per person

    python tools/free_month.py personal --source youtube --count 20

prints 20 links that each work once. Use these when a shared code is being passed around.
