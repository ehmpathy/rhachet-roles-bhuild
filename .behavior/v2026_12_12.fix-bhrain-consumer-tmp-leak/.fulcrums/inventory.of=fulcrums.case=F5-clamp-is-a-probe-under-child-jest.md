# F5 — the clamp is a probe suite under a child jest, install stubbed

## .the fork

the defect lives in the run lifecycle (setup → suites → teardown), so a unit test cannot observe it.

- **A** — a test spawns a child `jest -c jest.acceptance.config.ts` on two probe suites (one green, one red). each probe calls the real template findsert with the `pnpm install` step stubbed, and writes the path it got to a report file. the parent asserts that path is gone after the child exits
- **B** — the same, but over a real journey suite with the real install
- **C** — assert the config declares the hooks (a static read)

## .taken — A

- B costs a full install plus a full journey inside an acceptance tier already near its 5-minute budget (`rule.forbid.live-review-rosters-in-acceptance-journeys`)
- C proves the config, not the reclaim: a hook that runs and removes naught would pass it
- the install is not what leaks; the dir is. A stubs only the install, and exercises the real path, the real slot, and the real teardown
- A is red before the cure: the probe reports `/tmp/rhachet-roles-bhuild.bhrain-consumer.<stamp>`, and it survives the child run

## .rework — clean

- the probes and the parent test are new files; no caller depends on them

## .confidence — 75%, why low

- an install stub needs a seam in test infra (an env flag or an injected step); its shape is a blueprint call
- the probes must stay out of the main acceptance run's `testMatch` (a `*.probe.ts` name, matched only by the child's `--testMatch`)

## .where

- a new test beside `blackbox/role=behaver/.test/skill.init.behavior.guards.journey.ts`

## .verdict

(open)
