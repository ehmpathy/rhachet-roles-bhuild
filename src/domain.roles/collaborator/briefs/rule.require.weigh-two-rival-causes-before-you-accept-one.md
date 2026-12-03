# rule.require.weigh-two-rival-causes-before-you-accept-one

> **before a root cause is accepted (yours, a builder's, a peer's), name at least two rival causes, the cure each implies, and why the chosen one wins. one cause, unrivaled, is a guess with a cure attached.**

## .what

a collaborator takes a peer's answer as one candidate among several, never as the answer. the search is a solver's act: each rival cause comes with the cure it would imply, so the choice is between cures, read side by side.

| step | the act |
|---|---|
| 1 | write the offered cause and its cure, one line |
| 2 | name two rivals: other causes that would show the same symptom, each with its cure |
| 3 | for each, the read that would tell it apart (a file, a row, a ledger, a brief) |
| 4 | run the cheapest read that splits them; keep the cause it leaves up |
| 5 | state the win: why the chosen cause, and why not each rival |

the seat may hand steps 2 to 4 to its builder; the seat owns step 5, and does not accept a cause whose builder did not do them.

## .the case that proves it

a guard went dark. the builder offered one cause: "the host reads its hook file once at start", cure: respawn the seat. two rivals were in reach:

| cause | cure it implies | the read that splits them |
|---|---|---|
| the host reads hooks once at start | respawn | the manifest is read per event: refutes it |
| the guard has no row in the seat's hook manifest | add the row | a search of the manifest: no row for the guard. it holds |
| the guard's own program exits 0 on the event | repair the program | one run of it on a sample event |

the second won, and its cure is not a respawn. a respawn would have hid it until the next seat.

## .the test

> **which two rival causes did I weigh, what cure would each imply, and which read chose between them?**

none named → the cause is not yet accepted; say so, or run the search.

## .the mechanism

a role may build a stop check for this law: a reply line that states a cause as settled (root cause is, the cause is, caused by, is due to) is refused unless the reply holds three lines, each at a line start:

```
rival1: <another cause> · cure: <its cure>
rival2: <another cause> · cure: <its cure>
chosen: <why the cause wins, and the read that split them>
```

or the cause line is marked `(unverified)`.

## .enforcement

- a root cause accepted or relayed with no rival named = **blocker**
- a cure chosen whose rival's read was never run = **nitpick**

see: `rule.require.a-solution-with-each-problem`

---

written by human + beaver 🦫
