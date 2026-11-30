# F2 — the unread-screen reason shows from the first withhold

## .the fork

- **a.** count ticks per text; show the busy reason first, then the unread reason after N ticks
- **b.** show the unread reason from the first `focus-unrecognized` withhold

## .taken: b

- a mid-turn claude still draws its input box. rhachet's own capture (its `INPUT_QUEUE_HINT_MARKERS` docblock, 2026-09-18, live claude v2.1.87) shows a peer mid-turn with the box drawn and `Press up to edit queued messages` inside it. that screen reads `focus: input`, and the say enqueues and lands DELIVERED
- so `focus-unrecognized` never means *merely* busy. it is a screen whose box rhachet could not read: a labeled rule, a panel over the box (rhachet#856, a seat busy and unread at once), a boot. in no case is the peer merely busy, so a "busy, wait" first stage would mislead every tick it shows
- a wait helps only where the screen clears on its own: a boot, or a panel that closes. the daemon retries each tick, so such a text lands with no act. a labeled box rule never clears; only an upgraded rhachet lifts it. the reason names the fix for the case a wait can not cure, and the code comment in `asPhoneSayOutcome.ts` says the same. the vision yield's line "a wait does not help" sits under the approved stamp, so it stands as written and this entry is the reconciled record
- b needs no per-text tick count. a tick count on the record would write the text file every tick, which `setPhoneTextReasonIfChanged` exists to prevent

## .rework: clean

one lookup entry in `asPhoneSayOutcome.ts`, and its test case.

## .confidence: 85%, why below 93%

the wish names "more than a few ticks". b meets the outcome (the sender can tell a deaf peer from a busy one) and drops the delay. a transient boot screen now reads "unread" for a tick, which is true.

## .where

`src/domain.operations/phone/daemon/asPhoneSayOutcome.ts`

## .verdict

(best-guessed)
