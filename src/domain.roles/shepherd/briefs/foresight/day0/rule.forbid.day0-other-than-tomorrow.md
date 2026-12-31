# rule.forbid.day0-other-than-tomorrow

> **a roadmap's day 0 is never today, never past, and never later than tomorrow.**

| 👎 forbidden | 👍 instead |
|---|---|
| day 0 is the day the roadmap is built | the day after: today is already half spent |
| day 0 floats with the review or the approval | within one version it is fixed at `built` + 1 |
| day 0 padded to next week | tomorrow: the first day a crew can take a task cut today |
| the roadmap's prose names a day 0 other than its view's | one date in both |

## .the test

> **is `day0` exactly one day after `built`?** no → set it, and re-derive every day number and date.

## .enforcement

- `roadmap.render.set` refuses it (exit 2, the fix named), unless the content names why in `meta.day0Exempt`:
  a roadmap laid before this rule keeps its day 0. a new roadmap never takes the exemption
- a roadmap whose prose names a day 0 other than its view's = **blocker**

peer: `rule.require.day0-is-tomorrow`
