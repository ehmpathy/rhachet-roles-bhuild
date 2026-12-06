# F56 · one tree's unreadable mailbox root is a bulkhead, not a crash of the grove daemon

- **fork**: a daemon that meets one tree's unreadable mailbox root (e.g. `ENOTDIR`) either
  - throws, as the one-daemon-per-tree build did, so the fault stops the daemon and its lock is freed, or
  - logs the fault for that tree, by tree, with its cause, and serves every other tree; the daemon still goes idle and frees its lock
  - (a third shape a reviewer offered: serve the healthy trees, then throw the aggregate fault)
- **taken**: the bulkhead. log the fault for that tree alone, serve the rest
  - one daemon now serves every tree of a grove (S12, F19). a throw from one tree's bad root now stops delivery for every tree on the grove, where it once stopped only its own
  - peer round 5.1 i001 r6 raised that as a blocker; the repair (`setPhoneTreePassSafe`) absorbs only what `isPhoneFaultAbsorbable` allows, a system fault with an errno or a named refusal, and rethrows every other throw, so a defect in the daemon still fails loud
  - the faulted tree rests by backoff (`getOnePhoneDaemonBackoff`), so a bad root is not retried in a hot loop
  - serve-then-throw ends the daemon after one pass. the next wake meets the same bad root and throws again, so the healthy trees are served once per wake rather than for as long as the daemon lives, and the log fills with one crash per wake
  - the fault is never swallowed: it is logged with its tree and cause (`tree fault 1`, `ENOTDIR`), and `runPhoneDaemon.integration.test.ts` [case5] asserts that, the healthy tree's DELIVERED, the idle exit, and the freed lock
- **rework**: clean. one catch branch in the daemon loop, and its one test case. no caller is hardened against today's shape
- **confidence**: 85%. lowest because it changed a loud-fail a prior test pinned, and the human has not ruled on that change
- **where**: `runPhoneDaemon.ts` tree loop · `runPhoneDaemon.integration.test.ts` [case5] · catalog x111 · peer round 5.1 i001 r6 (`arch-hazards-maintenance`)
- **verdict**: open, for the commander
