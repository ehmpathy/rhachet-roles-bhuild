# F10 — "host" in the stall reason names the seat's host process, not the grove

- **fork:** (a) keep `stale host bundle` and "its host may run an older screen classifier" · (b) reword to a grove/tree/clone grain, as r001 nitpick.1 asks under `rule.forbid.address-by-repo-branch-or-box`
- **taken:** (a). the rule forbids `host` as a synonym of **grove**: an address grain, a machine. here `host` names the clone's runtime process (the rhachet host bundle that classifies the screen). that is no address, and no grove word can stand in for it: the grove did not go stale; the process that spawned on it did. the wish names the cause as "a stale host bundle", so the reason uses the wish's own term
- **evidence:** the cause compares `spawnedAt` of one clone (a process) against the tree's rhachet install time. two clones on one grove can differ: one stale, one fresh. a grove word would name both
- **rework:** clean. one string in `asPhoneTextStallReason` and its snapshots
- **confidence:** 80%. the doubt: a reader who knows the rule may misread `host` as the box. a rename to `seat bundle` would dodge that at the cost of the wish's word
- **where:** `src/domain.operations/phone/render/asPhoneTextStallReason.ts`
- **verdict:** —
