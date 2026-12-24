## the solution

no `rhachet-roles-bhuild.bhrain-consumer.*` temp dir survives an acceptance run, pass or fail. the suite removes its own dirs; no outside sweep runs.

- the cure rides test-fns 1.17.1 autoprune: every temp dir comes from `genTempDir`, whose name carries a run id, so a run reclaims its own dirs and spares a peer run's
- the shared bhrain consumer template builds in one slot, minted once per run by an acceptance `globalSetup` and read by each worker through an env key; a worker with no slot fails fast with a `ConstraintError` that names the fix
- the journey scene dirs and the test git repos move onto `genTempDir`, so they fall under the same cure
- a failed install, a build that died in another worker, and a wait that ran out each fail loud with a `MalfunctionError` tree that names the slot, the cause, and the fix; `TEST_FNS_KEEP=1` keeps a run's dirs for a look

## the clamp

`blackbox/role=behaver/skill.init.behavior.guards.tmp-leak.acceptance.test.ts` runs a green probe and a red probe under a child jest and proves no template or scene dir is left behind, for both.

- red without the cure: the dirs survive both probes
- green with the cure: 16 passed
- the six failure trees and the rendered messages of the three runtime failures are snapped

## for the operator

dirs the old code leaked stay on disk; the suite does not sweep them (F4). remove them once by hand: `rm -rf /tmp/rhachet-roles-bhuild.bhrain-consumer.*`

## open items for a human

- 25 acceptance failures in the dispatcher and behaver `role.init` suites are environmental and fail the same on main; see `5.3.verification.handoff.v1.to_foreman.md`
- the worktree carries uncommitted `.husky` and `.agent` changes that this change did not write (F7). the timestamp gate drops the `.eco/*` exemption its rule names, and `check.lockfile.sh` renames any git failure as no prior HEAD. a human owns the call on both
- the keyrack token for the pr push

## pushback footnote

- the cure rides test-fns autoprune, via a bump to 1.17.1 — `.fulcrums` F1 — overturned by a read that a smaller cure exists with no bump
- the template slot is minted in an acceptance globalSetup — F2 — overturned by a stat that a per-worker slot costs less than the shared build
- the scene dirs move onto genTempDir in this pr — F3 — overturned by a read that the move belongs in its own pr
- dirs already on a grove are not swept — F4 — overturned by a stat that the operator asks for a sweep
- the clamp is a probe suite under a child jest, install stubbed — F5 — overturned by a read that an in-process clamp proves the same
- the 25 acceptance failures are environmental — F6 — overturned by a stat that they pass on main in this grove
- the `.husky` changes are not this change's — F7 — overturned by a read of the commit history that this route wrote them
- pre-extant journey lines are left as found — F8 — overturned by a read that the rule demands the extraction
- the clamp drives test-infra internals, so it stays an acceptance file — F9 — overturned by a read that the repo splits files by grain
- the give.feedback test structure is left as found — F10 — overturned by a read that the restructure is small and safe
