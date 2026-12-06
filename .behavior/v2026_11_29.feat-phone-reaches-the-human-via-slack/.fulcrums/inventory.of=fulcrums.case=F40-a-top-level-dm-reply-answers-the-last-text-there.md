# fulcrum F40 · a top-level dm reply answers the last text there

## .the fork

a human answers in slack two ways: in the thread of a text, or as a fresh line in the dm. a thread
reply names its thread (`thread_ts`), which the router already matches to the seat's `out` copy. a
fresh line names no thread.

- (a) a fresh dm line answers the latest text the app posted in that dm: the receiver reads the
  dm's history back from the line, finds the app's last post, and hands its `ts` as the thread
- (b) a fresh dm line is dropped, logged; only a thread reply routes
- (c) a fresh dm line routes by a new router rule: the latest `out` record into that member

## .taken

(a). a human on a phone types into the dm; a thread tap is the rarer move. (a) keeps the router's
one rule (thread exid → seat) and adds one read (`conversations.history`, scope `im:history`, which
the receiver needs anyway). (c) needs the member's name from the sender's id, a reverse lookup the
keyrack can not do.

## .rework

clean. drop the history read in the receiver; a fresh line then hands no thread and is dropped (b),
and the heard notice gives way to the unrouted one.

## .confidence

80%. two seats that text one human interleave: a fresh line answers the latest of them, which may
not be the one the human meant. a thread reply is exact; the guide says so. the cost of a misroute
is bounded: the receiver answers each fresh line in its own thread with the seat that heard it and
how to choose another (`asPhoneSlackNoticeOfHeard`), so the human sees a wrong seat at once
(`skill.phone.slack.replies.acceptance` [t9], two seats).

## .where

- `src/domain.operations/phone/adapters/slack/` (the receiver)

## .verdict

open, for the commander.
