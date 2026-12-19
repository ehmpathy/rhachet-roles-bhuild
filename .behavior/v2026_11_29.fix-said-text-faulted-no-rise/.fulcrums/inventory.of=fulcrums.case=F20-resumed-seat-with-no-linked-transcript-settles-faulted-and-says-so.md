# F20 — a resumed seat with no linked transcript settles FAULTED, and says the read proves naught

## .the fork

rhachet links a transcript to a seat only when the transcript began at or after the seat spawned. a
seat that resumed an older session (each `crew.heal` revive with `--resume`, and any long-lived
re-enroll) writes into a transcript that predates it, so rhachet links none, and
`rhachet clone get --what story` answers `messages: []`, `total: 0`, exit 0. measured on a live
resumed seat of this grove. the phone read that as "not in the receiver transcript when read", a false
claim, and settled FAULTED.

- A. settle FAULTED, and name the empty read honestly: no transcript linked, so the read proves naught
- B. read the brain's transcript dir directly, past rhachet, to find the text
- C. settle such a text some new status (unproven), apart from FAULTED

## .taken

A. the phone reads a seat's story through rhachet's contract, and rhachet owns which transcript a seat
claims (the spawn window guards against a peer's transcript read as this seat's). B would duplicate
that guard here and couple the phone to a brain's on-disk layout. C is a new status every reader and
the notice must learn, a ripple past this pr. so the phone stays honest now, and a real DELIVERED for
such a seat follows from rhachet's own link fix with no change here: the read already goes through
`clone get`, and a linked story with the text settles DELIVERED by the extant path (`[case15][t0]`).

## .rework

clean: one branch and one reason tail in `getOnePhoneSayOutcomeChecked.ts`, its unit cases, the stub's
`lacks` story, and `[case15][t7]`.

## .confidence

85%. the doubt: until rhachet links resumed transcripts, a resumed seat's texts still read FAULTED
when the say sees no rise, so the sender is still asked to judge a resend; only the reason improves.

## .where

`src/domain.operations/phone/daemon/getOnePhoneSayOutcomeChecked.ts` · `getOnePhoneSayOutcomeChecked.test.ts`
`[case13]` `[case14]` · `skill.phone.acceptance` `[case15][t7]` · `blackbox/.test/infra/genRhachetStubBin.ts` ·
the root fix: `ehmpathy/rhachet` `beav/fix-clone-say-rise-on-emoji-text`

## .verdict

best-guessed, for the director.
