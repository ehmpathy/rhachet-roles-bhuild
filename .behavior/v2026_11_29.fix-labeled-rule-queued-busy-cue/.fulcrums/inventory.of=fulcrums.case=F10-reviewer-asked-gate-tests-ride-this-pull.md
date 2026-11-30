# F10 — the gate tests and the grovework fix ride this pull

## .the fork

- **a.** keep the `.husky` gate suites, the lockfile fix, and the grovework fix in this pull
- **b.** split them into their own pull, since the wish is the phone's queued-text reason

## .taken: a

- this pull's own l1 reviewers (ergo-contract-snapshots, i001 to i003) asked for the gate suites as
  a bar to pass 5.3, since this pull changes the hooks those gates sit behind
- the fresh clone case found a real lockfile defect, fixed and clamped here
- the grovework fix turns a red integration suite green on a grove, the suite this verification runs

## .rework: clean

each file is its own test or a one-hunk fix; a split moves them, with no ripple to the phone work.

## .confidence: 70%, why low

a reviewer of a later stage (`enroll-verif-test-intent`, i004) reads them as scope creep. the
director may prefer one pull per concern.

## .where

5.3 verification, l3 `enroll-verif-test-intent`, i004

## .verdict

open, for the director in the pull
