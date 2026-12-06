# fulcrum F28 · the nitpicks disputed in peer round i001

## .the fork

each nitpick of round i001 is fixed, or disputed with its reason. the disputed ones, each a clean rework:

| lane · concern | the point | disputed, because |
|---|---|---|
| r2 mech-failhides · nitpick.2 | the keyrack unlock wraps any shx fault as locked | the headline names what failed (the unlock), never a guess at why; keyrack's own words ride in `unlockFault`, and the hint is the exact command to rerun |
| r2 mech-failhides · nitpick.3 | `.husky/check.lockfile.sh` reads a prior HEAD with stderr dropped | not this route's code: the hook is the declapract template, staged as is; a fix belongs upstream |
| r3 mech-decode-friction · nitpick.1 | the grant builds its key commands and checks inline | each line is one named call (`asPhoneKeyrackSetCommand`) in a spread or a template; no step needs simulation to read |
| r3 mech-decode-friction · nitpick.2 | `genPhoneAuth` builds its command list inline | the same: one projection whose every field is a named call |
| r4 arch-opport-decomposition · nitpick.1 | `genPhoneAuthKey` / `getAllPhoneAuthKeys` may unlock a vault | the unlock is an idempotent write that leaves no domain record, and each file says so in its `.name` header; a split would make every caller unlock by hand before each read |
| r4 arch-opport-decomposition · nitpick.2 | `shxTty(command)` takes one positional value | it mirrors `shx(command)`, the extant shell seam this repo ships; one value sits inside the single-value exemption |
| r5 arch-smell-scopeleaks · nitpick.1 | the daemon daos name find-or-create `findsert` | `findsert` is a sanctioned dao verb (`rule.forbid.nonidempotent-mutations`: daos use findsert · upsert · delete); `gen` is the domain-operation verb |
| r5 arch-smell-scopeleaks · nitpick.2 · r7 arch-hazards-behavior · nitpick.2 | adapter methods destructure their input | they are the methods of one contract object (`PhoneAdapter`), typed by it; the contract names each field |
| r5 arch-smell-scopeleaks · nitpick.3 | `run(cmd, args)` in a test harness; `shx(command)` in the context | `run` mirrors `spawnSync(cmd, args)`, which it wraps one line below; `shx` and `shxTty` take one value, the extant shape of `shx` this repo already ships |
| r6 arch-hazards-maintenance · nitpick.3 | `as unknown as` on the keyrack fakes | `keyrack.get` is an overloaded generic of a dependency; each cast sits at that boundary with its `.note`, inside test utils alone |
| r9 ergo-friction-hazards · nitpick.4 | `user` in the carried pavement blueprint | a carried seed artifact, kept as it was carried; this route's own vision and blueprint already say member id |

## .taken

dispute each above; fix every other nitpick of the round.

## .rework

clean. each is a local edit in one file, with no caller to move.

## .confidence

85%. the lowest: r5 nitpick.3 on `shx`, a single-value seam the rule may still want as an input object.

## .where

`.reviews/peer/5.1.execution.from_vision._.review.i001.*`

## .verdict

open, for the commander.
