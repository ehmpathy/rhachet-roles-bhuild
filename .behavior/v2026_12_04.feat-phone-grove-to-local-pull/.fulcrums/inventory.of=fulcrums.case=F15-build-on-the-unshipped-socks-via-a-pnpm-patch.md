# F15 — build on the unshipped rhachet socks, with a pnpm patch until they ship

## .the fork

the local hand-off from the exchange to a tree needs a socket, a ledger, and one run per event. rhachet's tree `beav/feat-mech-budgets-quarantine-via-daemon-framework` briefs all three and ships none.

- A: build our own local socket and ledger, and migrate later
- B: wait for their tree
- C: `pnpm patch` rhachet at an exact version to add the behavior their briefs name, and remove the patch when they ship

## .taken: C

- A breaks `rule.forbid.adhoc-daemons` (a role never binds its own listener), and a migrate later rewrites it
- B blocks the pr
- C runs the tests on their contract now; the seam `deliverPulledEntry` keeps its body when the patch goes
- the patch is evidence for their crew: each gap in a brief is recorded in `appendix/evidence.sock-contract-patch.md`

## .rework: clean

the patch is one file set under `patches/`, and the seam is one function.

## .confidence: 65%

their briefs may move, and Q1 (the grove half as a keep) and Q2 (a tree copy needs a live actor) are open.

## .where

`patches/rhachet@<version>.patch`, `package.json` `pnpm.patchedDependencies`, `deliverPulledEntry`.

## .verdict

ruled for by the commander.
