---
rework: clean
revoke: two-way
confidence: 80%
verdict: upheld by the shepherd of rhachet-briefs-ehmpathy#16, way b
---
# F001: read bhrain's readers by their dist path, in one adapter

## the fork

#876 asks each judge to read heads, cascades, and disputes the way bhrain#960 does. bhrain v0.46.0 has `asDocWithHead`, `getAllCascades`, `getAllDisputesUnsure`, but none is in its `exports` (only `./sdk/route` and cli entries). three paths:

- **a. reimplement** in bhuild. `asDocWithHead` is 20 lines; but `getAllDisputesUnsure` reads bhrain's passage reports and absorptions, its ledger internals. a copy drifts the day bhrain changes its ledger
- **b. load bhrain's own dist files** by a path resolved from its `package.json`, in one adapter, and ask bhrain to export them (CR001). the two readers agree by construction
- **c. wait** for bhrain to export them first

## taken: b

the reads are bhrain's, so the code that reads them should be bhrain's. one adapter file is the only place that knows the path; when CR001 lands it becomes one import from `rhachet-roles-bhrain/sdk/route`.

## rework: clean

one file swaps its import lines. no caller changes.

## revoke: two-way

internal code; naught published depends on the path.

## confidence: 80%, why not higher

a dist path past `exports` breaks on a bhrain file move with no semver signal. the adapter's integration test catches it at the next bump, not at the move.

## where

`src/domain.operations/route/ship/` (adapter), CR001.
