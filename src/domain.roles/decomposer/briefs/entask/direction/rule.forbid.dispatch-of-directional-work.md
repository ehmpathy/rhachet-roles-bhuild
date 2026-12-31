# rule.forbid.dispatch-of-directional-work

> **never dispatch, and never leave unmarked, a milestone drawn only to show where the work goes next.**

| 👎 forbidden | 👍 instead |
|---|---|
| unapproved work in the tasktree with no mark | `"directional": true` on its major |
| a crew sprouted for a directional task | it waits to be cut into its own surbehavior |
| a dispatched task that waits on directional work | cut the wait, or approve and dispatch the work |
| a major half dispatched, half directional | split it first (`rule.forbid.overpacked-majors`) |

## .the test

> **"if a supervisor dispatched all the tasktree names, would it build work no human approved?"** yes → mark it.

## .enforcement

- unapproved work in the tasktree with no `directional` mark = **blocker**
- directional work dispatched or shepherded = **blocker**
- a dispatched task that waits on directional work = **blocker** (the render refuses it)

peer: `rule.require.directional-work-marked-and-undispatched`
