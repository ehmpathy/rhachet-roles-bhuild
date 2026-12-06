# fulcrum F51 · the nitpicks disputed in peer round i005

## .the fork

peer round i005 (l3) raised 13 nitpicks, all `better`. five were fixed:

- the timer now covers the body read
- inbound link and mention markup now reads as the human saw it
- seat words post with `mrkdwn: false`
- an empty channel lookup names the private-channel limit
- a thread matches by workspace, not by adapter alone

two point at their own fulcrums: the cap unit (F49) and replies in scope with a second token (F43).
this entry has the seven left open.

for each: (a) fix it this round, or (b) leave it, with the reason below.

## .taken

(b), per point.

| point | why it stays |
|---|---|
| r10 · a routed reply gets no ack in slack | an ack is a reaction (`reactions:write`, a new grant the human must approve) or a second post that buzzes his phone once per reply. the seat's `--re` answer is the ack the human waits for. the newest-post rule for a fresh dm line is in the readme and the hello |
| r10 · the 20-line history cap can drop a fresh dm line | it fires only when the human types 20 lines one after another with no app post among them; the drop then gets the unrouted notice, so it is never silent |
| r10 · a 4001-8000 char body has no snap of what slack shows | slack's own split is the far end's render; the live send is the human's (F27). the send path is snapped up to the 8000-char refusal |
| r10 · the i007 repair note is stale on the messages tab | a taken is the record of its round; the code, the fix text, and its test agree with the manifest today |
| r11 · REFUSED vs FAULTED rests on a doc, not a type | the port doc declares the contract (i004 n1). a marker class with one adapter restates the doc; the `prepare` phase is the cure, owed when a second adapter lands |
| r11 · the stray sweep is kept by four callers | each read path that shows a status calls it; a sweep inside the dao read would hide a write inside a `get` the other way round. the daemon pass is the right home, and it ships with the receiver split (F50) |
| r11 · the reach is rebuilt in two places, and the adapter seam passes the full context | both are internal: no caller sees a wrong value today. the seam narrows in the type, so a new adapter cannot call the prompt without a compile error |

## .rework

clean. each is a local change with no contract or caller ripple.

## .confidence

75%. each point is right in kind. a commander who wants any one now can have it as a clean change.

## .where

- `src/domain.operations/phone/adapters/slack/genPhoneSlackReceiver.ts` (ack, history cap)
- `src/domain.operations/phone/adapters/asPhoneEmitOutcomeOfThrow.ts` (refusal class)
- `src/domain.operations/phone/text/setPhoneTextsViaAdapterFaultedIfStale.ts` (stray sweep)

## .verdict

open, for the commander.
