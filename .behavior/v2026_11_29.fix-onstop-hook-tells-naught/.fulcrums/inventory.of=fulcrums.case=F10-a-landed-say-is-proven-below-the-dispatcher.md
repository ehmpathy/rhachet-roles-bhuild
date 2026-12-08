# F10 — a say that lands is proven below the dispatcher grain, never through a live race

## .the fork

two 5.3 reviewers ask for one shape at a higher grain: a daemon say that lands (`clone say`
success; e16, the live claim whose say lands, so the hook stays silent).

- **a.** stage it live: a real peer clone, a daemon that says the text inside the 30s hook, and the
  hook observed to stay silent
- **b.** prove each part at the grain that can observe it: the decision
  (`isPhoneStopOwnBlockOwed.test.ts`, a live claim alone owes no block), the settle against a real
  mailbox (`setPhoneText.integration.test.ts` `[case20]`), the success parse via the phone suites'
  fakes, and the whole live in the byhand playtest

## .taken: b

- a clone may not enroll a peer clone (rhachet's enroll depth budget), so (a) can not run in any
  suite here
- (a) would also be a race: the hook must observe the claim while the say is in flight. a pass
  would prove a race won, never the contract
- the parts that carry the risk (the claim decision, the settle) are each proven on real code and a
  real mailbox

## .rework: clean

a new `given` in `hook.phone.onStop.acceptance.test.ts` once a suite can enroll a peer clone; no
code changes.

## .confidence: 85%

low part: the join of the parts (the hook reads a claim the daemon set) is proven only byhand.

## .where

- `src/domain.operations/phone/stop/isPhoneStopOwnBlockOwed.test.ts`
- `src/domain.operations/phone/text/setPhoneText.integration.test.ts` `[case20]`
- `src/access/sdks/sdkRhachetClone.integration.test.ts` `[case1][t1]` (the `.note`)

## .verdict

open — for the council at the close.
