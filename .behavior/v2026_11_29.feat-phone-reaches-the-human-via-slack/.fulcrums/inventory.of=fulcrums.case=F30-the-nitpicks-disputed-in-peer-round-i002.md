# fulcrum F30 · the nitpicks disputed in peer round i002

## .the fork

round i002 raised thirteen nitpicks. ten are fixed. three are disputed, each below with its reason.

## .taken

### r2 nitpick.2 · the daemon log append catch

`runPhoneDaemon`'s `log` writes one diagnostic line, fire and forget (`void`). a rethrow there is no
fail loud: it is an unhandled rejection that kills the daemon, and with it every tree's delivery,
over a log line. the catch already reports loud, on stderr, as `💥 MalfunctionError`. a fault that
matters to delivery (the mailbox, the lock) is read and written on paths with their own catches,
which do rethrow defects (`isPhoneFaultAbsorbable`).

### r4 nitpick.1 · `findsert` on the two registry daos

`rule.forbid.nonidempotent-mutations` names the dao verbs outright: "daos: `findByUnique`,
`findsert`, `upsert`, `deleteByUnique`". `gen` is the domain-operation verb; `findsert` is the dao
verb. `daoPhoneMailbox.gen` is a dao that composes a uuid, which is why it takes the operation verb.

### r9 nitpick.1 · no acceptance journey for `phone.auth del`

caught as a dream (`.dream/v2026_11_30.test.phone-auth-del-acceptance-journey.md`). `del` is a
human-only verb at a tty; its render is snapped at the unit grain (`asPhoneAuthOutput` case5,
case6) and its behavior at the operation grain (`genPhoneAuth.integration` case1: removed, a
second del a no-op, the receiver dropped). the journey owes a keyrack home with a set key to
remove, beyond what this route's loopback builds.

## .rework

clean. each is a small change in one file, or one new acceptance case.

## .confidence

80%.

## .where

- `src/domain.operations/phone/daemon/runPhoneDaemon.ts`
- `src/access/daos/daoPhoneDaemonRegistry/index.ts` · `src/access/daos/daoPhoneDaemonReceivers/index.ts`
- `blackbox/role=dispatcher/skill.phone.slack.acceptance.test.ts`

## .verdict

open, for the commander.
