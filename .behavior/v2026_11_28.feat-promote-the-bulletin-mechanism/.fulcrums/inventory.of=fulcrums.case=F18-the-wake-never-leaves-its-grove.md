# F18 — the wake never leaves its grove, so this diff owes no new grove connection test

## .the fork

- **a.** add a real two-grove integration test of `sdkGrove` in this diff, over real ssh to a second machine
- **b.** keep the grove connection as the phone's own contract: the wake reaches only the worktrees of this repo on this grove, so it never dials a grove, and its tests assert that it does not

## .taken

b. `setBulletinWakes` lists the worktrees of the repo on this grove (`git worktree list`) and drops each wake into a local inbox. no code path in the wake calls `sdkGrove.call`; `setPhoneWakeDelivery.integration` supplies a grove whose `call` throws, which is the clamp that the wake stays local. the grove connection, its fake in `setPhoneText.integration`, and its stand-in ssh acceptance all ship with phone.text (#572), unchanged in contract by this diff.

## .rework

clean: a cross-grove wake would be a new experience (a post that reaches a seat on another grove), itemized in the vision, with its own grove test then.

## .confidence

85%. low only in that a reviewer may read the phone.text test file, touched here for the fault split, as new grove surface.

## .where

- `src/domain.operations/bulletin/setBulletinWakes.ts`
- `src/domain.operations/phone/wake/setPhoneWakeDelivery.integration.test.ts`

## .verdict

disputed on review (5.3 i001 r3); awaits the council.
