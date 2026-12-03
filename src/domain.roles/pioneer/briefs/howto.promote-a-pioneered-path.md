# howto.promote-a-pioneered-path

## .what

how a pioneered path graduates from its seam into the package that owns it.

## .when it is ready

promote when all four hold:
- **proven** — it ran for real, in more than one seat or tree, and its journal shows it
- **stable** — its last several uses changed its shape little or not at all
- **decomposed** — its repeated steps are verbs, each with a test
- **owned** — you can name the repo whose domain it belongs to

one absent → keep it on the seam, and name which one is owed.

🔴 **prove first, promote after.** a pioneered path is promoted only once its proof has passed. no upstream task, issue, pr, or push before then: a draft of the task may wait locally, and it is rewritten from the proven patch at promote. an upstream ask filed mid-build ships a design the patch has not yet proven, and its reviewers spend on a target that shifts.

🔴 **a land is local; a promote is public.** to land a file live writes its promotion row and a task draft, and files naught upstream. the one act that files the task is the promote, and it refuses until the proof has passed. the filed body ends with a line that names the proof that passed; an alarm on a delivered promotion that lacks it is owed.

## .the checklist

1. **name the owner** — the repo whose domain it belongs to, in the home orgs
2. **dispatch the absorb task** — one full-body radio task into that repo: what it is, where the
   pioneer copy lives, its journal and tests, and the acceptance criteria
   - 🔴 the task tells the absorb crew: **retain the behavior, critique the mechanism.** the
     behavior (the contract, the outputs, the edge cases its tests clamp) is what the field proved;
     keep it, and keep those tests green. the mechanism was built where no mechanic booted (a
     lead seat), so the crew reviews it hard against its own mechanic rules and rebuilds what
     fails them. a behavior change is a separate, named decision, never a side effect of a rewrite
   - 🔴 where the pioneer copy is a **mod** of a package role (`.agent/repo=.mods/role=<role>/`), the
     task names the owner role, and the mod's files already sit at the paths that role holds: the
     absorb is a move of those files, plus the mechanism review. a shadow is a change of a held
     file, an add is a new file; its `say:` or `ref:` glob becomes a line of the owner role's `boot.yml`
3. **keep the pioneer copy live** until the release lands; never block current consumers on it.
   before the absorb pr reaches the human, trial its built commit here
   (`howto.trial-install-a-built-commit`). a pavement too large for a
   pnpm patch skips the patch: it is built in its own tree of the owner package, trial-installed,
   then that tree is the promote
4. **switch consumers** — each tree enrolls the released package in place of the seam
5. **retire the seam** — remove the root copy and its links, and post a bulletin that names the
   new home. a mod retires by `rhx upgrade` to the release, a diff of each mod file against the
   released file (naught left), the deletion of the mod files, and the delete of the mod dir once
   it is empty; `rhx init --hooks` returns the role to its published layout
6. **keep the journal** — the howto moves into the owner package with the code

## .the carry: what a promotion pr holds

> **a promotion carries the live copy to its owner, byte-equal, and owns only its own patch.** the live copy is what the field proved; a guess of it is a new design.

| when… | then… |
|---|---|
| the live copy is untracked | commit it to a tracked branch first, edit it there; never author a fresh copy from a read of it |
| a wish asks for an outcome | search the owner base for that outcome first; shipped there → one scope call, not a port |
| the owner already carries the cure inflight | ride that branch; a duplicate port forks the cure |
| you class each path against the owner base | **absent** or **ahead** → copy. **stale** → refresh the live copy from the base, never copy it up. **removed** → leave it removed. **local** (fits one seat only) → keep it local. **equal** → skip |
| every path is stale, local, or equal | halt and report the drift; no empty pr |
| the drift is wide | land by behavior (`rule.always.pioneer-in-tree-or-promote-up-tree`), never one diff of a drifted file that sources what the target lacks |
| a review finds a flaw in carried code | the carry stays byte-equal; the flaw goes to the owner as a follow-up task, never as an edit in the carry |
| your cure meets a surface another owner's rule governs | conform toward that rule; keep your clamp; never ship a local exception |
| the owner base is red | cure it at cause in your pr, or hand it off by name; never mute, park, copy, or weaken a clamp. a presence gate that passes an unrun clamp is a mute |
| red tests are not of this change | name each in the pr body with its owner |
| a patch has no suite in reach | a dream with its red and green shape; never a bare patch (`rule.require.a-clamp-ships-with-its-patch`) |
| a change sits in the checkout before the route began | it stays out of the pr, named as not authored |

the end: a promotion ends only at a pr in the owner repo that is ready for final review: open, suites added, ci green, a release-shape title, a body that links the task. a task dispatched is a handoff, not a promotion. the law, by seat: `rule.require.a-promotion-ends-at-a-shipgate-pr`.

## .a cure of a skill already released upstream

a pioneer cure (an in-tree edit, a mod, a pnpm patch) of a skill its owner package has released
skips the wait above: the field already proved the skill, and every consumer of the
release still runs the defect. the cure is done only after all six, in order:

1. **prove it here** — red then green, and the measure that named the defect reads back inside its bound
2. **triage at land** — the same turn the cure lands: owner repo, released there (yes or no), by a
   read of the release, never from memory. no → the checklist above. yes → steps 3 to 6
3. **dispatch the fix upstream** — one full-body task into the owner repo (cause, cure, the
   red-then-green test, the measured gain), ranked by that gain, so it competes
   for a crew like any cure; never parked behind the pioneer copy
4. **drive it to release ready** — the crew's pr in the owner repo: stones passed, suite green,
   title final. the seat that pioneered the cure owns this hour, and chases it
5. **trial its built commit** — install the pr's head sha into a trial tree, with a proof that runs the cured path; then revert. the sha and the proof output go into
   the ask row below. never a live seat; never committed
   (`rule.always.trial-a-built-commit-before-review`, `howto.trial-install-a-built-commit`)
6. **put it on the human's review queue** — one row: the pr link, minutes to
   review, what its merge unblocks, and the trial proof. the human's review is the gate; the seat never merges

a cure landed here with step 2 unread, or released-yes with no upstream task, is half a cure.

## .what never happens

- a promotion that breaks the trees that used the pioneer copy
- a seam left in place after its release landed — two homes for one concept drift
- a promotion with no tests, or no howto
- a promotion that copies the pioneer mechanism unreviewed, or changes its behavior in silence

---

written by human + beaver 🦫
