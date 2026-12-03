# rule.forbid.poll-a-peer-for-what-it-should-say

> **never ask a seat for state it should publish. a poll or a status chase is the symptom of a mute producer. cure the channel at the producer.**

| ⛔ forbidden | ✅ instead |
|---|---|
| a send that asks a seat "status?" or "where does X stand" | read the trace the seat publishes (route, goal log, pr, board) |
| a tick that re-reads each seat on a timer to learn what changed | subscribe: the seat's change fires a signal to its readers |
| a chase after an hour passed | the producer's own tool flags its miss at the hour; cure that tool |
| a faster poll or a richer query for a mute producer | restore the channel: the producer publishes on each state change |
| a trace read as a poll, then a send to confirm it | trust the trace; a doubt about it goes to the producer's tool as a defect |
| a superior drills into a subordinate's seat before its report lands | check the report when it arrives, never ahead of it; a status ask goes out at most once per report window, and only after silence |
| a verification read of a subordinate's work, done by the superior | a subagent does the read; the superior reads only the verdict |
| a chase sent again on a row that has not changed | a chase fires once per state of the chased row; an unchanged row is withheld |
| a chase of a row held at the superior's own gate | never chase it: the wait is the superior's, so clear the gate |

a read of a published artifact is no poll. it is stigmergy: the trace carries the state. the defect is the question sent to a seat.

## .why

- the producer holds the fact; a question costs a transfer and loses detail (Hayek)
- a trace beats a message: it needs no peer present and no peer aware (Grassé)
- a poll prices the superior's attention at each output (agency cost, Williamson)
- an organ never polls: the heart's sensors signal on change, unasked

## .the test

> **did the seat speak when its state changed? if I had to ask, the channel is the defect.**

no → name the absent signal, and dispatch its cure to the producer's tool this turn.

## .enforcement

- a status send to a seat whose state a trace already holds = **blocker**
- a timer loop that polls where a signal could fire = **nitpick**; a repeat after the channel was named broken = **blocker**

peer: `rule.always.mechanize-the-repeated-top-down-act.md` · `rule.always.publish-your-state-on-change.md` · research: `define.delegation.distributed-autonomy.md`

---

written by human + beaver 🦫
