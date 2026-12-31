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
