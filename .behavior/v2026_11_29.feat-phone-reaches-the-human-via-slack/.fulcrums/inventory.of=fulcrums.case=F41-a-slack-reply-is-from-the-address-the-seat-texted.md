# fulcrum F41 · a slack reply is from the address the seat texted

## .the fork

an inbound text carries `from`, the sender's canonical address. slack hands the receiver a member
id (`U…`), and the canonical address names the member by the name a human gave at `phone.contacts
set`. the keyrack keys names to ids, never ids to names.

- (a) the router sets `from` to the address of the `out` copy the reply answers: the member the
  seat texted for a dm, the channel for a channel thread
- (b) the receiver names the sender by its slack id, `phone://slack=<ws>/member=<U…>`
- (c) the receiver reads every member key of the reach to reverse the id

## .taken

(a). in a dm the only one who can answer is the member the seat texted, so (a) is exact there. in a
channel thread any member can answer; (a) names the channel, the same address the seat sent to, so
a seat's `--re` reply goes back where the thread lives. the contract's `from` becomes nullable for
a receiver that can not name the sender; the router fills it.

## .rework

clean. a receiver that can name its sender sets `from`, and the router keeps it.

## .confidence

75%. in a channel thread the seat does not learn which member answered.

## .where

- `src/domain.objects/phone/PhoneInboundText.ts`
- `src/domain.operations/phone/text/setPhoneTextFromInbound.ts`

## .verdict

open, for the commander.
