# fulcrum F45 · a reply is admitted by the thread the seat began

## .the fork

the vision said an inbound text from an address that is not a contact is dropped, so a stranger
on slack cannot reach a seat. the reply leg ships, so the rule needs a concrete test.

- (a) admit by the thread: a reply routes into any thread a seat began, at an address a human
  granted it (a member's dm, or a channel)
- (b) admit by the sender everywhere: check each reply's sender against the seat's book
- (c) admit by the thread in a dm, and by the sender in a channel (an allowlist of member ids)
- (d) admit by the thread in a dm; a channel is for posts alone, and no channel line reaches a seat

## .taken

(d). a dm has one member, the one the grant named, so its thread is admission enough. a public
channel admits anyone who joins, and a seat has repo and shell access: under (a), a stranger who
joins could put words in a seat's session as if a granted human wrote them (peer round i006, an
urgent blocker). (c) is the right return of channel replies, but it needs the sender's member id
carried and checked against ids the keyrack keeps per seat, which is more than a round's change.
the invariant is `[i007]`; a002 is retired.

## .rework

clean. (c) adds the sender id to the inbound text and a check before the write; the receiver's
one-line channel cut is then lifted for an allowlisted sender.

## .confidence

85%. a commander who wants channel replies now would pick (c), and it is a clean addition.

## .where

- `src/domain.operations/phone/adapters/slack/genPhoneSlackReceiver.ts` (the channel cut)
- `.agent/repo=.this/role=any/briefs/domain/subdomain=phone/inventory.of=invariant.case=i007-a-seat-hears-only-a-human-a-human-granted.md`

## .verdict

open, for the commander.
