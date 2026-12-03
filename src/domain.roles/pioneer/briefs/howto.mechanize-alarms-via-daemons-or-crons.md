# howto.mechanize-alarms-via-daemons-or-crons

> **an alarm is a mechanism with no brain in its loop. on a clock it reads one fact of the world, holds it to a bound, and wakes the seat that owns the cure. it is the rung for a state that goes bad while no seat acts.**

## .when it is the right rung

| the defect | the rung |
|---|---|
| a miss beside a verb call (a flag left out, a step skipped, a promise left open) | a pointer in that verb's output, or a refusal at its own boundary, first. an alarm there is a late copy of a cue the verb could give at once |
| a state that goes bad while no seat acts (a seat wedged at a modal, a goal past its hour, a disk at its red line, a cron that lapsed) | an alarm. no verb runs, so no pointer and no refusal can fire |

a pointer and a refusal need a seat to run a verb. an alarm needs none. reach for it only when the bad state can stand with every seat idle.

## .price first

the change that adds an alarm states its price before any other part, on its cost line where the role declares its mechanisms:

- wall ms and cpu ms per tick, measured, never "cheap"
- the tick rate, and so the load it adds per day
- what one tick reads (one stat, one ssh per grove, one api call) and what one fire sends

an alarm that rides a fleet read pays that whole read each tick. when the heavy fleet reads are turned off for cost, each alarm that rode them goes dark with them. a price stated late becomes a switch some later seat must throw.

- **one alarm per state change, never one per tick.** key it on the state (the seat, the kind), never on the value read. a re-wake while the state stands is the same alarm, on a slower named cadence, with its age
- **debounce.** the state must stand its age bound, at least two reads, before it fires

## .the parts

| part | holds | absent looks like |
|---|---|---|
| the watched read | one fact, cheap, no brain: a pid alive, a pane shape, a file age, a count | a model asked to judge, or a fleet sweep for one fact |
| the bound | a number and an age: past N, for M minutes. the age keeps a transient silent | a bound with no age: each blip fires |
| the owner | the seat that holds the cure, named from a record (the ledger, the route owner, the goal's seat). never the human. a wedged seat cannot hear its own alarm, so the owner is one seat up | an alarm to all, or to the human |
| the message | what, where, its age, and the exact call that clears it, runnable as printed | a vague "look at x" |
| the wake path | how the text reaches an idle seat: a send into its session that waits on no prompt | a line in a prompt hook |

two limits of the wake path:

- a prompt hook speaks only when a seat takes a prompt. an idle seat hears none of it
- a send into a session never types into a modal. a seat at a modal cannot be woken by an alarm sent to itself; its superior must be

## .daemon or cron

| choose | when | owes |
|---|---|---|
| a daemon | an event stream, or a bound under a minute | a single-instance lock (a pid record checked at boot), a restart path (a findsert that spawns it when none is live), an exit when it holds no work, a log that quiets repeats |
| a timer | a periodic read, a bound of minutes or more | a oneshot unit, a wall bound shorter than its cadence, nice, a cadence off the minutes peers use |

a session cron is bound to its session: it dies with the session and lapses after a span. a durable alarm rides a system timer; the unit shape is in `tactic.pioneer-a-measure-via-a-user-timer`. the install is a plan-first verb (`set`, then `--mode apply`), never a raw unit write.

## .who watches the watcher

a silent alarm reads as green. it is the worst failure: the state goes bad, and the absence of a wake reads as health.

- each tick writes a last-tick stamp
- a cheap read outside the alarm's own process checks the stamp's age and exits 2 past it. a dead timer cannot alarm about itself
- that read rides another carrier than the alarm. two on one switch go dark together

## .false alarms

- name each false kind in the alarm's header: a state that reads bad and is not (a park on purpose, a read that could not reach its subject)
- tell them apart in the message: a read that could not reach says `unread`, never the prior state
- a deliberate stop (a park, a pause) is no subject and keeps no clock
- an alarm ignored twice is cured (its bound, its key, its owner) or retired. a third repeat trains the owner to skip the next true one

## .it never acts on judgment

an alarm wakes a brain; it does not answer for one. it may do one fixed act with no choice in it (a respawn at a picker no one picks), and alarms when that act fails. a cure that needs a choice goes to the owner.

## .the test

> **if this state went bad with every seat idle, what would tell whom, within what bound, at what cost?**

a blank in any of the four → the alarm is owed. name the read, the bound, the owner, and the price, and the rung that lands it.

## .the peers, no twin

- `rule.always.mechanize-each-vital-trait-up-the-ladder`: the climb of any trait to wired. an alarm is the rung for a trait whose miss has no verb near it
- `howto.pioneer-a-guarantee`: its check reads the world against each promise. an alarm is that check on a clock, for when no seat runs it
- `tactic.pioneer-a-measure-via-a-user-timer`: a measure on a timer, its series, and its exit 2 law. this howto is the wake a breach owes, and the parts any alarm owes, with or without a series
- `howto.mechanize-via-skill-pointers`: the pointer rung, for a miss beside a verb call. a pointer needs a verb to run; an alarm is the rung where none runs
- `tactic.quarantine-wasteful-pavement-until-earned`: where an alarm goes when its price passes its line

---

written by human + beaver 🦫
