# F21 — a live say and a real ssh to a second grove stay out of the hermetic suites

- **fork:** (a) prove the two transports at the grain this pr changes: the real rhachet binary for the roster shape it now reads, and the real far-side `phone.inbox` cli for the payload key it now writes · (b) stand up a live two-clone rhachet session and a real sshd to a second grove inside the suite, as r003 blockers 1 and 2 ask
- **taken:** (a)
  - this pr changes neither transport. the say still runs `rhachet clone say` and reads the same released / withheld json; the grove call still runs `phone.inbox` over the same ssh line. what it adds is one roster key (`spawnedAt`) and one payload key (`stalled`)
  - the roster key is proven against the real rhachet binary: `sdkRhachetClone` case7 seeds the actor and identity records rhachet writes at enroll, and the real `clone list` emits `spawnedAt` in the instant form the stall cause compares
  - the payload key is proven on the real far side: acceptance case14 [t1] stalls a text on the crew grove's daemon, and the director grove's built `phone.inbox set` takes the mirror with `stalled: true`; the director's thread reads STALLED with its cause, then clears once the text lands. the ssh hop is a stub that execs the remote command locally, the one part not live
  - a live say needs a live clone session; a clone may not enroll another (rhachet's enroll depth budget), and ci has no clone. a real second grove needs a second machine and its key. both are out of reach in a hermetic suite, and neither is a surface this pr altered
  - the released-say success shape predates this pr and is owned by the phone's base suites and rhachet's own
- **rework:** clean. a live suite that runs on a grove with two seats can be added later, apart from this pr
- **confidence:** 75%
- **where:** `src/access/sdks/sdkRhachetClone.integration.test.ts` case7 · `blackbox/role=dispatcher/skill.phone.acceptance.test.ts` case14 [t1]
- **verdict:** —
