# rule.require.a-wait-channel-carries-its-own-age

> **any channel where one seat waits on another (an inbox, a queue, a radio, a handoff) ships with the age of its oldest wait. the sender owns that age, a superior reads it, and it goes red with no help from the receiver.**

a seat is graded on the work it pushes out. a seat that stops pushes naught, so a duty it owes leaves naught to grade, and it vanishes with its holder. only the age of the wait survives the holder.

| ⛔ forbidden | ✅ instead |
|---|---|
| a channel whose only signal reaches the receiver | the oldest wait's age, shown where the sender and a superior read |
| a count of open waits | the age of the oldest, red past its bound: a count stays high in health and trains the reader to skip it |
| a sender's notice of a miss sent into the same channel | a second path that does not pass through the receiver |
| a resend into a silent seat, then a second ask stacked in its dead inbox | a hand-off is open until it arrives: the sender owns the count and the alarm, the receiver owns the arrival and its proof; read the receiver's state, then raise it once to your superior |
| a delegated unit with no named owner, or an owner that differs from the order | one named owner per unit; flag an orphan and a mismatch by name; an idle wait lists its age |
| a seat that ends with asks open | it hands over its open asks by name; a dead receiver looks slow, so read its state before a resend, and escalate once |
| a new channel reviewed with no age | the age is part of the channel, built before it ships |

test, before a channel ships: **if the receiver died now, who would see it, and within what hour?** no seat, or no hour → the age is owed.

enforcement: a new wait channel with no sender-owned age = **blocker** · a count where an age would serve = **nitpick**.
peer: `rule.forbid.poll-a-peer-for-what-it-should-say.md` · `rule.always.publish-your-state-on-change.md`

---

written by human + beaver 🦫
