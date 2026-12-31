# catalog.of=rug.review-defect

> **a review declares what it expects: its view, its asks, its lessons. a rug defect is a gap between what the review expected and what the shepherd did.** three defects, each with why it is bad and a forbid + require pair.

the root of the shepherd's review rules: each rule below cites it as its why. each defect is only possible for the shepherd, since each is an act off the pull (tasks, trees, the roadmap). a builder crew's push lands on the pull, in the reviewer's diff.

| defect | the gap | forbid | require |
|---|---|---|---|
| 🧶 rugpull | the shepherd changed what the reviewer saw, out from under them | `rule.forbid.rugpulls` | `rule.require.post-each-change-on-the-pull-for-the-reviewer-to-pick` |
| 🌀 rugdiff | the shepherd misread the review, and the misread caused needless churn | `rule.forbid.rugdiffs` | `rule.require.read-the-whole-review-and-the-head-before-a-task` |
| 🕳️ rugloss | the shepherd lost a review's lesson at either leg: pull → blueprint and roadmap, or blueprint → each task it touches | `rule.forbid.ruglosses` | `rule.require.absorb-each-review-lesson-into-the-blueprint` |

---

## 🧶 rugpull

**what it is:** a change to what the reviewer saw, after their review, that they never saw land: an addition, or a removal of what they saw.

**the review expected:** that the pull it approved is the pull that ships.

**why it is bad**
- the approval no longer covers what ships; a change unseen ships under an approval it never earned
- the reviewer must re-read the whole pull each time, since no prior read stands; their attention is the scarcest resource in the fleet
- one rugpull teaches the reviewer that any reviewed pull may have moved

**forbid:** a shepherd change pushed onto a reviewed pull · work the reviewer saw moved off the pull, unposted.
**require:** each change the shepherd wants on a reviewed pull is posted on the pull, through the coordinator; the reviewer picks: into this pull, or a followup.
**test:** could the reviewer, from the pull alone, name every change since their review?

---

## 🌀 rugdiff

**what it is:** an act on a misread of the review: a task cut for work the head already has, or for an ask the review said to fix on its pull, or a split the review never declared.

**the review expected:** its asks done where it said, as it said.

**why it is bad**
- work is done twice: a crew rebuilds what the tree already did, then someone reconciles the two
- the reviewer explains the same ask twice: asked on the pull, answered on the pull, back on their queue as a new task
- the review's own split is overridden by the shepherd's read
- the roadmap drifts from the tree, since tasks name work already at the head
- it looks like diligence, yet it skipped the replies and the head

**forbid:** a task cut from a crew's report of the review · a task for work at the head · a task for an ask the review said to fix now · a split decided from the hour, the size, or the roadmap.
**require:** before a task is cut, read every comment, every reply, and the code at the head, by tool; follow the split the review declares; a task names the file at the head that proves its work absent.
**test:** does my act follow what the review said, at the head as it stands?

---

## 🕳️ rugloss

**what it is:** a review lesson that touches the blueprint (scope, acceptance, a seam, a wait, an invariant, a shared name) lost at either leg. leg 1, pull → blueprint and roadmap: left in its pull thread. leg 2, blueprint → each task it touches: written down, and never carried to an open task's crew or a task not begun.

**the review expected:** its lesson to shape the rest of the work.

**why it is bad**
- the next task repeats the defect the review just caught; every task that shares the seam builds against the old design
- the reviewer teaches the same lesson again, task after task
- the blueprint lies: its next reader rebuilds a design the reviewer turned down
- the lesson dies with the pull; once it merges, its threads leave view, and only the blueprint survives

**forbid:** a blueprint lesson left only in a pull thread · a lesson in the blueprint with a task it touches untold · a review item past one pulse with no disposition · a pulse that skips the pull read · a crew's enbriefed lesson copied, not cited.
**require:** each pulse, read each task's review; a lesson that touches the blueprint goes into the blueprint and the roadmap at once, then to each task it touches, open or not begun (a law: `rule.require.carry-each-review-law-to-every-task`). a lesson the builder crew already enbriefed is cited, and the shepherd absorbs only what it means for the roadmap and the seams.
**test:** if the blueprint were read today with every pull closed, would it say what the reviewers taught, and does each task it touches know it?

---

## .a case, in sandpine

a lesson-reminders roadmap, task M5.3.1B, whose pull took a review of 40 inline comments. the shepherd cut three new tasks from a crew's report of that review. the review's own thread showed the crew had already done two of the asks at the head, and had been told to fix the third on the pull itself. two tasks rebuilt work the tree had, and one restated an ask of its own pull: a 🌀 rugdiff. separately, the review taught that a reminder send needs an idempotency key, a seam every task shares. the lesson stayed in the thread, and the next task built a send without a key: a 🕳️ rugloss.

## .peers

- `rule.require.enbrief-each-lesson`: a lesson becomes a rule, and the shepherd reads what the crew landed first
- `rule.forbid.reopen-a-settled-call-without-an-argument`: a settled call moves only by an argument
- `rule.forbid.ask-a-rebase-before-review`: a rebase is a push the reviewer may still send back
- `rule.require.read-peer-services-before-an-infra-ask`: the first read before an ask for infra
