# F15 — the husky changes are not this route's

- **fork**: restore the `.eco/*` exemption in `.husky/check.timestamps.sh`, re-stamp its lock, and
  add `pipefail` to `.husky/check.secrets.sh` inside this pr, or leave the staged `.husky` files
  to their own change
- **taken**: leave them. the files were staged in the worktree before this route began, they
  promote no mod, and the wish's bounds name no hook. an edit here would bury a hook decision in a
  promote pr, and the lock stamps the hook's exact bytes
- **rework**: clean — drop the `.husky` paths from the diff, or land them in a pr of their own with
  the exemption restored and the lock re-stamped
- **confidence**: 60%; two reviewers read the `.eco/*` drop as a regression of a rule this repo
  carries, and the diff since main does show it
- **proof the drop bites**: the full integration run (2898 pass, 1 fail) fails one test,
  `ecowork.commit` `[case46] the committed data passes every check pre-commit runs`, because the
  staged `check.timestamps.sh` halts on `.eco/priority.csv`. HEAD's copy exempts `.eco/*` and
  passes. so while the staged `.husky` files sit in the worktree, the suite is red
- **where**: `.husky/check.timestamps.sh`, `.husky/check.timestamps.lock.sh`, `.husky/check.secrets.sh`
- **verdict**: the wisher ruled that the files ride this pr as staged (S17), and that the cure of
  the red test rides too (S19)
- **cure**: the prioritizer writes a day in place of a clock time, and cuts what a prior version
  wrote on open. the hook, its lock, and the test's claim are untouched. `[case62]` clamps the cut;
  ci is the first run of both

## what the ride costs, which the verdict above never named

the 5.3 review (i001 r012 blocker.1, r011 nitpick.10) found a loss this entry had left out:

- **two lines of the halt are gone**: `fix: cut it to a datestamp (YYYY-MM-DD), or mask the time`, and
  the `why:` line with the path of the brief. a blocked committer now reads "remove them, zero
  exceptions", and no word says a plain date passes
- **one case is gone with them**: `the brief its why: line names is on disk in this repo`. the gate
  prints no such path now, so the case has no subject here

the call on it:

- **fork**: take the older gate back, take a newer one, ride with this one and ask upstream, or say the
  fix beside the gate
- **taken**: say it beside the gate, and ask upstream too. `check.timestamps.hint.sh` prints the fix and
  the brief after a refusal. it adds words alone: the verdict, the exit code, and the locked gate stand.
  the lost case is back, at the grain a committer meets it: a real commit
- **found upstream**: the gate on the practice's main prints a `fix:` line again ("remove them, or mask
  each one"). it still names no date, so that ask is sent: `ehmpathy/declapract-typescript-ehmpathy#1104`
- **why not the newer gate here**: it halts on more forms, with open reports of false halts on a
  lockfile hash (#951, #1001). that is an upgrade with its own proof, not a line of this pr
- **rework**: clean. drop the hint once the practice's own gate names a date
- **revoke**: two-way
- **verdict**: ruled by the wisher (S61): fix it
