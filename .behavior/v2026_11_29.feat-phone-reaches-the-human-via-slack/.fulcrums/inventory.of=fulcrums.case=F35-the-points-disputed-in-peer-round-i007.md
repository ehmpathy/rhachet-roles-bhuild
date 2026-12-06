# F35 — the points disputed in peer round i007 (l3: r10)

- rework: clean
- confidence: 80% — the live proof is a human's act, by the human's own call; the other three are deliberate shapes
- status: open for the commander

## .the forks

| lane · concern | the point | taken | why |
|---|---|---|---|
| r10 · blocker.3 | the wish's first done-means item (a live send DELIVERED, the same words in slack) has no proof; the live test is red in CI; it posts one dm only | the test is extended, the live run stays the human's | the live test now posts a dm, a reply in its thread (`[t2]`, asserts the reply's `thread_ts`), and a channel post (`[t3]`). it reads only keys a human writes via `phone.auth gen` and `phone.contacts set`, and fails loud with the command until they exist (F27, S16); a skip would hide the gap. the live run, and how a release gate treats the red, is the human's call; the pr body names both |
| r10 · nitpick.1 | a channel hello fans out: each seat that adds a channel posts its own hello there | keep | each hello names the seat that will post, so a reader of the channel learns each new voice once, at its add. one add per seat, never per send |
| r10 · nitpick.4 | the cap is 300 a minute, past slack's own ~1 a second per channel | keep, per the human | the human set 300 (S17); slack's own 429 settles FAULTED with the wait named, so a burst past slack's limit is bounded by slack and reported. the pr body names it |
| r10 · nitpick.5 | x37 (slack splits a long text) and x39 (a channel reply lands in its thread) are itemized, unchecked | keep itemized | the live test now posts a dm thread reply and a channel post; a long-text split is slack's display, not a loss of words. both stay itemized, with the live test as their nearest proof |

## .where

`.reviews/peer/5.1.execution.from_vision._.review.i007.*.r010.*`

## .verdict

open — the commander may take any entry; each rework is clean.
