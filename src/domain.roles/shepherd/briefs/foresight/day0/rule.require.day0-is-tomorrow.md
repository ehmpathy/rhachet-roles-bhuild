# rule.require.day0-is-tomorrow

> **a roadmap's day 0 is the day after the roadmap is built.** every task may start tomorrow.

## .what

- `meta.day0` = `meta.built` + 1 day, in every content file of a roadmap
- a new version built on a later day takes its own tomorrow; within one version, day 0 never floats with the review or the approval
- the roadmap's prose says the same date (`day 0 is <weekday> <iso date>`), and every day number and date it names counts from it

## .why

- a day 0 of today counts a day already half spent, and one in the past schedules work that never ran: every date the roadmap shows reads a day early
- a day 0 past tomorrow pads the roadmap with idle days no task asked for
- tomorrow is the first day a crew can be handed a task cut today

## .the test

> **is `day0` exactly one day after `built`?**

yes → it is right. no → set `day0` to `built` + 1, and re-derive every day number and date in the roadmap from it.

## .enforcement

- `roadmap.render.set` refuses content whose `day0` is not `built` + 1 (exit 2, the fix named)
- a roadmap whose day 0 was laid before this rule keeps it: its content names why in `meta.day0Exempt` (a non-empty string), and the render skips the check. a new roadmap never takes the exemption
- a roadmap whose prose names a day 0 other than its view's = **blocker**

## .see also

- `rule.forbid.day0-other-than-tomorrow` — the forbid peer
- `howto.render-a-roadmap` — where day 0 is set, in the content's `meta`
