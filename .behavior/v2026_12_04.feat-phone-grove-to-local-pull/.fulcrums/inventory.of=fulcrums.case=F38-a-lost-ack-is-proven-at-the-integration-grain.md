# F38 — E5 (a lost ack still says once) is proven at the integration grain, not in acceptance

## .the fork

r010 blocker.4 asks for an acceptance test of each demoed tether case. case15 [t1] now covers E6,
E13, E14, E29, and the withdraw after a take. E5 needs one ack lost on the wire.

- **a.** teach the stub ssh to drop one ack line, then assert one say
- **b.** keep E5 at `runPhoneTether.integration.test.ts` [case2], where the ack is dropped by a
  stub reader, and the inbox findsert dedupes the second take

## .taken — b

- a stub ssh that rewrites the wire would test the stub, not the phone: the real reader and the
  real ssh never drop a line on cue
- the dedupe that makes E5 true is the inbox findsert on the uuid, which the integration test drives
  with the real code

## .rework — clean

an acceptance case can be added behind a stub-ssh flag later, in the test alone.

## .confidence — 75%

## .where

- `src/domain.operations/phone/exchange/runPhoneTether.integration.test.ts` [case2]
- `blackbox/role=dispatcher/skill.phone.acceptance.test.ts` [case15][t1]

## .verdict

reversed (enroll-impl-behavior-intent blocker.4, level 3 round 2). a real lost ack needs no stub
that rewrites the wire: freeze the laptop exchange (SIGSTOP) while its tether is open, and the real
reader offers the text, hears no beat, and exits. on thaw (SIGCONT) the exchange takes the offer
still in its pipe, its ack goes to a reader that left, and the redial's scan offers the text again.
case15 [t2] asserts that order in the exchange log and one say. the half-open close (i009) rides
the same step, at a 3s beat via `PHONE_EXCHANGE_HEARTBEAT_MS` (F44).
