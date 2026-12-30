# F18 — the `.husky/` timestamp gate is the declapract upgrade's, not this work's

- **fork:** this work edits or reverts the uncommitted `.husky/` changes to keep its own files
  committable · this work leaves `.husky/` as found
- **taken:** leave `.husky/` as found. the changes there came from a declapract upgrade that sits
  uncommitted in the worktree; the bound for this work says not to touch `.husky/`
- **why:** the gate halts a file only if it carries a clock value. the files this work adds carry
  none, and the clamps assert it
- **rework:** clean. the upgrade lands or is dropped by its own owner, and no file here depends on it
- **confidence:** 70%
- **scope:** every `.husky/` file that shows as changed or new in the worktree is the upgrade's:
  `check.timestamps.sh`, `check.timestamps.lock.sh`, `check.secrets.sh`, `check.yalc.sh`,
  `check.lockfile.sh`, `check.nvm.sh`, `pre-commit`, `commit-msg`. the pr this work opens stages
  none of them, so the diff the pr carries has no `.husky/` file and no halt word to snap. a
  reviewer that reads the worktree diff meets them; the pr diff does not
- **where:** `.husky/check.timestamps.sh`, `.husky/check.lockfile.sh`, `.husky/check.secrets.sh`,
  `.husky/check.timestamps.lock.sh`, `.husky/check.yalc.sh`
- **verdict:** best-guessed; awaits the wisher
