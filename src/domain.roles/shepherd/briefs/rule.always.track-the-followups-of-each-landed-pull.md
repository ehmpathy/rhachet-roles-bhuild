# rule.always.track-the-followups-of-each-landed-pull

> **each followup a landed pull leaves is a task on the roadmap, with its gate and its owner repo, the turn the pull merges.**

a followup that lives only in a pull body, a review thread, or a `.dream/` file has no owner who reaches it. the roadmap is the one list the shepherd chases, so a followup off it is lost.

## .what counts as a followup

| the pull leaves | the task it becomes |
|---|---|
| a dream it caught | the dream's fix, in the dream's owner repo |
| an "until X" step (a dual publish, an alias, a shim) | the move that makes X true, then the drop of the step |
| an open risk in its release notes | the cure, where a cure exists; else the risk itself, gated on its cure upstream |
| a stopgap to drop | the drop, gated on the real fix |
| a subscriber or caller to move | one task per repo that must move |

## .the shape of each task

- **slug**: a patch under the fast follows, in dependency order
- **gate**: what it waits on: the pull released, a topic on prod, another task
- **owner repo**: the one repo whose pull closes it
- **source**: the pull, its thread or dream, so the reader can trace it back

## .the cues, when then

| when… | then… |
|---|---|
| a pull of this route merges | read its body, threads, and dreams for followups, that turn |
| a pull body says "until", "for now", "stopgap", "followup", "once every" | each phrase names a task; find it on the roadmap, or add it |
| a crew catches a dream in its pull | the dream is a task, or a declined one with its why |
| a release note names an open risk | the risk has a task, or the sponsor accepted it on record |
| you first-pass a pull | list its followups in the pass, so none waits for the merge to surface |

## .the test

> **for each pull this route has landed: does every followup it left sit on the roadmap, with a gate and an owner repo?**

## .a case, in sandpine

the lesson-reminders pull merged with the line "dual publish `reminder.sent` until every subscriber moves". no task stood for the drop. the shepherd added one task per subscriber repo, each gated on the release, and one task to drop the dual publish, gated on the last of them.

## .enforcement

- a landed pull's followup that lives only in a pull body, a thread, or a dream = **blocker**
- a followup task with no gate or no owner repo = **blocker**
- a sweep that skips a merged pull = **nitpick**

peer: `rule.forbid.untracked-followups` · `rule.require.a-followup-is-one-explicit-proposal` (how a followup is proposed on a pull) · `rule.require.chase-what-runs-behind` (how each roadmap task is chased)
