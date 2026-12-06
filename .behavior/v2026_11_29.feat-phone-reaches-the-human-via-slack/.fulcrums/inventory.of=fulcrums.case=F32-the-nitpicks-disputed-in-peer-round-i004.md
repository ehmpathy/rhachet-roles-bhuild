# F32 — the nitpicks disputed in peer round i004 (l3: r10, r11)

- rework: clean
- confidence: 85% — each point is a scope or a human call, not a defect, and a later round can take it whole
- status: open for the commander

## .the forks

| lane · concern | the point | taken | why |
|---|---|---|---|
| r10 · nitpick.1 | inbound admission has no contact check | defer | the reply leg is cut from this wish (F6); its admission rule lands with it. the dream that carries the reply leg names this check |
| r10 · nitpick.2 | the vision promises the token is read once per process | keep | each `phone.text set` is its own process, so a read per send is a read per process (same as F31, r8 nitpick.5) |
| r10 · nitpick.4 | x54, a quiet tree drops out of the daemon, has no acceptance case | prove at integration | x54 is an alterpath. the idle span is a constant of the cli, so an acceptance case would wait it out in real time. `runPhoneDaemon` takes `idleExit` as an input, and `runPhoneDaemon.integration.test.ts` proves "each quiet tree dropped out, and the daemon went idle" |
| r11 · nitpick.9 | a revoke leaves the contact's slack id in the keyrack; a later grant reuses it | keep, as a decided assumption | the keyrack is the human's; a revoke run by a clone must never delete a human's key (i001 lets a clone narrow the book, never touch the human's vault). a later grant is always a human at a tty, and the live hello goes to the id a human once set; a human who wants a fresh id runs `rhx keyrack del` first |
| r11 · nitpick.10 | does the reply-leg base (protocol 2 daemon, receiver host) stay? | keep | the human ruled the receiver host is built now (S12, F21 overturned). the takeover of a protocol 1 daemon is already proven: `genPhoneDaemon.integration.test.ts` [case5] |

## .where

`.reviews/peer/5.1.execution.from_vision._.review.i004.*.r010.*` and `*.r011.*`

## .verdict

open — the commander may take any entry; each rework is clean.
