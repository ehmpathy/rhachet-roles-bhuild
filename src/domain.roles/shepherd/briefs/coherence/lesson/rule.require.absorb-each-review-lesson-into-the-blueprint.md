# rule.require.absorb-each-review-lesson-into-the-blueprint

> **every review item on a pull of the roadmap's tasks is feedback to the shepherd too.** read it each pulse, and carry each lesson that touches the blueprint into the blueprint and the roadmap at once, then to each task it touches, open or not begun.

a review item = a review, a review comment, or a pull comment from the sponsor or any reviewer. a crew's own replies are answers, not feedback.

## .how, per item

0. **read by tool, never from a crew report.** each pulse, read each pull with `gh api --method GET` on its comments, its reviews, and its issue comments, with every reply on the thread. a pull with no read in a pulse is a gap
1. **the builder crew is the first pass; the shepherd converges with it.** the crew has the context of its pull and sets its view there, where a call is open to contrast. read the crew's answer, then converge: take the crew's answer and the review's call as the shared line. no reflexive concession, and no second-guess of a crew on what its pull alone can show. the shepherd contrasts only where its wider view (the roadmap, the seams across tasks) shows a clear defect the crew cannot see from its pull; then it raises that contrast to the reviewer through the coordinator, with the defect named. a call put back with no argument is forbidden (`rule.forbid.reopen-a-settled-call-without-an-argument`)
2. **does it touch the blueprint?** a scope, an acceptance, a seam, a wait, an invariant, a name the tasks share
   - no → it is the task's own; record it as read
   - yes → amend the blueprint at once, and the roadmap (its task section, and its content if a date or a wait moves)
3. **then carry it to each task it touches, on any pull or none**, the same pulse: an open task's crew is told through the coordinator; a task not begun has its section amended. the review's own asks follow the split it declares: an ask it calls a followup gets a followup task (after the reviewer picks, `rule.require.post-each-change-on-the-pull-for-the-reviewer-to-pick`); every other ask lands on that pull's own tree. before a task is cut, read the whole review and the head (`rule.require.read-the-whole-review-and-the-head-before-a-task`)
4. **a lesson the builder crew already enbriefed is cited.** read what the crew landed or sent (its tree, its radio tasks, its replies on the pull); the shepherd absorbs only what the lesson means for the roadmap and the seams
5. **post each disposition** on the task's line in the execution yield, the same pulse; each ask to a crew goes through the coordinator

## .the cues

| when | then |
|---|---|
| a pulse runs | read every pull's review feedback before the check-in |
| a crew reports a review | read the comments yourself; the report is a summary |
| a comment touches more than its own file | it is a blueprint change; absorb it there first |
| the crew answered a review item on its thread | read the answer first; converge with it unless the roadmap or a seam shows a defect the crew cannot see |
| the shepherd sees a defect only the wider view shows | name it, and raise the contrast to the reviewer through the coordinator |

## .the test

> **if the blueprint were read today with every pull closed, would it say what the reviewers taught, and does each task it touches know it?**

no to either → absorb it, and carry it.

## .enforcement

- a review item older than one pulse with no disposition = **blocker**
- a blueprint-level lesson left only in a pull thread = **blocker**
- a lesson in the blueprint with a task it touches untold past one pulse = **blocker**
- a contrast raised with no bigger-picture defect named = **blocker**
- a crew second-guessed on what its pull alone can show, or a reflexive concession of a call the roadmap shows is a defect = **blocker**
- a crew's enbriefed lesson copied, not cited = **blocker**
- a pulse that skips the pull read = **blocker**

## .why

a blueprint is a how, and the pull is where it gets tested. what the pull teaches must go back up to the
blueprint, or the next task builds on a how already proven wrong.

`catalog.of=rug.review-defect._.md`, the rugloss entry: a review lesson that reaches only its pull thread drifts from the blueprint, and every task that shares the seam builds against the old design.

## .see also

- `rule.forbid.ruglosses`: the forbid peer
- `rule.require.enbrief-each-lesson`: why the lesson also becomes a rule
- `rule.require.review-the-seams-between-tasks`: the first pass this extends
- `catalog.of=rug.review-defect._.md`: the root
