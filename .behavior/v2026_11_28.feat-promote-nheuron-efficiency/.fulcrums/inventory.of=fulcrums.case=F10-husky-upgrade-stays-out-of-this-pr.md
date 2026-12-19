# F10 — the uncommitted `.husky` upgrade stays out of this pr

- **the fork**: the worktree carries an uncommitted declapract `.husky` upgrade (`check.timestamps.sh` rewrite, new `check.secrets.sh` and `check.timestamps.lock.sh`, `.gitattributes`). peers graded its defects as this pr's: the dropped `.eco/*` exemption (r1.blocker.1), a fail-open secret-scan pipe (r2.nitpick.4), a positional bash function (r4.nitpick.3), its presence in the diff at all (r8.nitpick.2). options: (a) fix each defect here and ship the upgrade in this pr · (b) set the upgrade aside, commit items 32–35 under the committed hook, restore it after
- **taken**: (b), as the human chose. the upgrade is not among items 32–35; its defects are real and ride with the upgrade, not with this pr
- **how**: the upgrade sits aside in the gitignored `.temp/husky-aside/` for the rest of the drive, so the reviewed diff equals the pr's diff (`.husky` and `.gitattributes` match HEAD); it is restored once the pr is pushed
- **cost**: the defects ride with the upgrade until it lands; the `.eco/*` regression is caught as a dream so it lands with the fix
- **rework**: clean — the upgrade is untouched, so a later pr takes it whole
- **confidence**: 95% — a human scope call, recorded in this route's seeds
- **where**: `.husky/*`, `.gitattributes`
- **verdict**: — (human ruled scope; council rules the dispute)
