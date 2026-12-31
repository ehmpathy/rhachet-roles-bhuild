# rule.forbid.term=ticket

> **the unit of a tasktree is a `task`, never a `ticket`.**

| 👎 | 👍 |
|---|---|
| ticket, tickets | task, tasks |
| ticket slug | task slug (`M2.1.1F`) |
| ticketize, ticket out | entask (`define.entaskment`) |

## .why

- **one word from the cut to the dispatch.** the dispatcher already names the unit a task
  (`radio.task.push`, `radio.task.pull`, `radio.task.queue`), and so does the roadmap. a second
  word for the same unit is a synonym, and a reader must check whether the two differ
- `ticket` borrows an issue tracker's frame; the unit here is a release a crew delivers, whatever
  channel carries it

## .scope

every artifact the decomposer writes: a tasktree, its guard's self reviews, a dispatch, a
brief. a verbatim seed `.said` keeps its words; a prior artifact is fixed on contact.

## .enforcement

- `ticket` in a decomposer artifact = **blocker**
