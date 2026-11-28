# rule.always.track-every-ask

## .what

> **every order you take and every ask you make goes into your goal store the moment it arrives. it is updated as it moves, and closed only on evidence.**

the goal store is the mandatory home: the durable store of goals your seat enrolls. a stream
entry, a seed, a report line, or a queue row may carry the same objective too, but none of them
replaces the store. for a dispatch, radio and eco.priority sit on top of it
(`define.capture-first-and-work-it-out.md`).

## .what the store holds, per goal

each goal holds the words it came from (verbatim), who it came from, its gate (the check that
proves it done), and its status as it moves. it closes when the gate passes, never on your word.

## .the verbs, via bhrain achiever's goal store

any store that holds those four fields serves. `bhrain/achiever` ships one to every repo that
enrolls it; its verbs:

| act | verb |
|---|---|
| take an order, make an ask | `rhx goal.memory.set --slug <s> --why.ask '<their words, verbatim>' --why.purpose '<why it matters>' --why.benefit '<what it enables>' --what.outcome '<the end state>' --how.task '<the next act>' --how.gate '<the check that proves it done>' --source peer:human --status.choice enqueued --status.reason '<from superior\|peer\|self>'` |
| it moves | `rhx goal.memory.set --slug <s> --status.choice inflight --status.reason '<one line>'` |
| read what is open | `rhx goal.memory.get --scope repo` |
| close it | `rhx goal.memory.set --slug <s> --status.choice fulfilled --status.reason '<the gate that passed>'` |
| drop it | `rhx goal.memory.set --slug <s> --status.choice blocked --status.reason '<text that quotes the drop>'` |

## .why

a session ends; context compacts; a seat changes occupant. an objective held only in context is
lost the moment any of those happen, and the party who made it learns of the loss only when the
outcome never arrives. the goal store lets the party above put the ask down and trust it is
tracked, and an onStop nudge (achiever's `rhx goal.triage.infer --when hook.onStop`) reminds the
seat of what is open.

## .the cues

| when… | then… |
|---|---|
| the party above gives an order | set a goal from the superior, its words verbatim |
| you send an ask up | set a goal from yourself, with what it unblocks |
| it moves | update its status |
| a value is absent (a grade, a size) | capture anyway; the guess goes in the status, marked a guess |
| your context is about to compact | every open objective is already in the goal store, or you set it now |
| the party above sends asks mid-turn, several at once | 🔴 each gets its goal before your next other tool call, and your reply lists them by slug; never work them from context first; a batch worked from context leaves the party above to ask how each was tracked |
| an ask is a question | 🔴 a goal is not an answer. answer each question in this same reply, with what you know and what you do not; the goal tracks only the work the answer leaves; questions saved as goals and left unanswered leave the asker to wait |
| you set or read a goal | it carries a severity and a due date, and you work the open list in that order: overdue, then sev, then due. a flat list of 100+ goals is no plan |

## .enforcement

- an order received with no goal in the store = **blocker**
- a goal closed with no gate that passed = **blocker**
- an open ask reported from memory rather than read from the store = **nitpick**

peer: `rule.forbid.an-ask-held-only-in-context`

worked case: a flat list of open goals in the hundreds, none ranked, the oldest stale for hours. every ask was tracked, and no plan existed to work them.

---

written by human + beaver 🦫
