# define.shippable-and-shipgate

> **a task is shippable once only its shipgate is left. the shipgate is where the sponsor approves its
> release.** one is a status a task has; the other is the place it stands while it has it.

| term | kind | sense | whose |
|---|---|---|---|
| **shippable** | a status | the task's work is complete: built, proven, its pull open. no work is left, only the release | the crew earns it |
| **shipgate** | a gate | the one point where a pull waits for the sponsor's word to release it to users | the sponsor opens it |

## .the order

```
started ──▶ shippable ──▶ [ shipgate ] ──▶ released
 the crew builds,          the shepherd's first pass,
 the shepherd approves     then the sponsor's approval
```

- started, shippable, and released are dates a task posts. the shipgate stands between the last two
- each task has one shipgate. a surbehavior has none of its own: it ships as its tasks
- every gate before shippable is the shepherd's
  (`rule.require.shepherd-approves-each-subbehavior-up-to-the-shipgate`)

## .how it is read

- shippable = its route is complete, or its pull merged, or a shippable date is posted
  (`roadmap.progress.get`)
- `shippable-late` = its code ran past its laid days and it is not yet shippable: the crew's move
- `release-late` on a shippable task = it waits at its shipgate: the reviewer's move

## .not to be confused

| it looks shippable | why it is not |
|---|---|
| the code is written, its route is open | its proof is still owed |
| its pull is open as a draft | the crew says it is not done |

a red check or an asked change on a shippable task never moves it back. it still stands at its
shipgate, and the next move is the crew's.

## .see also

- `define.roles-in-behavior-delivery` — who sits in which seat
- `howto.run-a-shepherd-pulse` — the alarms that read both terms
