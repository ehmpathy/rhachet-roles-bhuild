# a003 — a far-end id names one text per reach

## .statement

within one reach (slack: one workspace), the far end's id of a text names that text alone. a reply's thread id finds one `out` copy, and a reply's own id keys one `in` copy.

## .evidence

slack promises a `ts` unique per channel, not per workspace. a `ts` is a microsecond clock value, so two posts in two channels of one workspace share one only when both land in the same microsecond.

## .strength

strong in practice, unpromised in contract.

## .blast radius, and the response on each break

| break | what would happen | response |
|---|---|---|
| two `out` copies of one reach share a thread id | the router could pick the wrong copy | absorbed: the router asks admission of each candidate and lands in the first whose contact admits the writer. a misroute stays impossible (`[i007]`), and a real reply is found |
| two replies of one reach share an id, into one seat | the second would find the first's `in` copy and land naught | surfaced: the router sees the extant copy answers another text, drops this one, and logs `(a003)` with the ids. no body or writer id reaches the log |

## .what would retire it

a thread key that carries the channel beside the id. that changes the record shape of every `out` and `in` copy, so it waits for a second adapter or a seen break.

## .review by

when a second adapter lands, or a log names `(a003)`.
