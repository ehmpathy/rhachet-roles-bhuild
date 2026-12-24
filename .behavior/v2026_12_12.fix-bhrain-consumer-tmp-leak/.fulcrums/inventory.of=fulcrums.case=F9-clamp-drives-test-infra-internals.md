# F9 — the clamp drives test-infra internals, so it stays an acceptance file

## .the fork

a reviewer grades the clamp as an acceptance test that acts on internal operations, never through a public contract.

- **A** — keep the file under acceptance: its subject is test infra (the template slot, the globalSetup, the child jest), and no public contract fronts that
- **B** — move the operation-level cases to an integration file, keep only the child-jest case under acceptance

## .taken — A

- the operations are the product of this change; the acceptance config mints the slot env key and runs the globalSetup, so the file must run under that config
- the child jest case runs the cure end to end, and the operation cases prove its fail-loud edges

## .rework — clean

- a later pr can split the file by grain; the cases move, none changes

## .confidence — 60%, why low

- the rule reads plain: an acceptance action goes through a contract
- the split may be what the repo wants

## .where

- the pr body, under the pushback footnote

## .verdict

(open)
