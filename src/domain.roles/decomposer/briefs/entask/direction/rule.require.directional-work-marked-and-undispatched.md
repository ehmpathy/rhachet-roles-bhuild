# rule.require.directional-work-marked-and-undispatched

> **a milestone the tasktree draws to show where the work goes next, but that this work will not
> build, is marked `directional`. directional work is never dispatched and never shepherded here.
> it waits to be cut into its own surbehavior.**

## .what directional means

| directional work | dispatched work |
|---|---|
| anchors the direction: where the work goes after this route | the work this route delivers |
| not approved; still under review | approved with the roadmap |
| never dispatched, never shepherded by a supervisor in this work | dispatched, shepherded to release |
| promoted later, in its own behavior, cut into its own tasktree | ships here |

a whole major is directional, with every minor and task under it. a dispatched major is never half
directional: split it first (`rule.forbid.overpacked-majors`).

## .why mark it at all

- the direction informs today's choices: a reader sees why a seam is left open, or where a term will
  be reused
- unmarked, it reads as a promise: a supervisor dispatches it, a crew builds it, and an unreviewed
  cut ships
- dropped, the direction is lost, and the next decomposer re-derives it

## .how to mark it

- in the tasktree content: `"directional": true` on the major
- the view draws it faint, as a ghost, labelled `(directional, not dispatched)`; the lede's last day
  and the critical path read dispatched work alone
- the render refuses: a dispatched task that waits on directional work, and a critical path or
  cutover that names it
- the roadmap yield names the major directional in its title

## .the test

> **"if a supervisor dispatched all the tasktree names, would it build work no human approved?"**

yes → that work is directional; mark it.

## .the worked case

the prepaid lesson packs of sandpine, a surf school: M6, the schedule tuner, and M7, the
instructor's own payout account, anchor where the lesson work goes after prepaid. the sponsor
marked both directional; the critical path then ended at M4.1.2B, day 11.

## .enforcement

- unapproved work in the tasktree with no `directional` mark = **blocker**
- directional work dispatched or shepherded = **blocker**
- a dispatched task that waits on directional work = **blocker** (the render refuses it)

## .see also

- `rule.forbid.dispatch-of-directional-work` — the forbid peer
- `howto.render-a-roadmap` (role shepherd) — the content field and the ghost mark
- `rule.forbid.overpacked-majors` — split a half-directional major first
