# rule.require.choose-the-cheapest-rung-that-holds-the-cure

> **every cure lands its floor first: a brief that holds the law, and, where a behavior is constrained, the constraint as an invariant entry. then walk the rungs in order and add the first that holds the cure: a skill pointer, a skill guard, an alarm by daemon or cron, and only then a hook. a Stop hook is the last resort.**

## .the rungs, in order

| rung | its cost | where it fires | it holds |
|---|---|---|---|
| the floor: a brief, plus a constraint entry | a file or two, no process | at boot, and wherever a reader looks up the behavior | the law and the why; the invariant a mechanism enforces. never skipped, never the whole cure where a higher rung holds |
| a skill pointer | one line of output | after the act, in the output of the verb just run | a next act a seat owes and may forget; it informs, never refuses |
| a skill guard | a few lines in the verb, no process of its own | at the one door of the act, before any write | an invariant on one act that every path reaches through one verb |
| an alarm by daemon or cron | a timer or a daemon, a price per tick | on a clock, after the bad state stands | a state that goes bad while no verb runs |
| a hook | a process per event, a wire to keep alive | at every event of its kind, on every seat | an act no verb owns, with no state a clock can read |
| a Stop hook | a process and a possible held reply on every stop of every seat; dies silent when its wire is absent | at every stop of every seat | the last resort, when each rung above cannot hold it |

## .the floor, always

- a brief is the lowest rung of every cure, never skipped. where no brief holds the law, the cure adds one (`rule.always.mechanize-each-vital-trait-up-the-ladder`, § enbrief a defect first)
- where the cure constrains a behavior, it also records the constraint as an invariant entry, placed per `rule.require.a-constraint-is-paved-under-the-role-its-behavior-constrains`, with a note per mechanism that holds it
- the least a cure may land is the floor. a higher rung is added on top of it wherever one holds; a mechanism never replaces it

## .the walk, above the floor

1. **a pointer?** the miss is a next act a seat forgets right after a verb runs green → `howto.mechanize-via-skill-pointers`
2. **a guard?** the miss breaks an invariant on one act, the act has one door, and that verb can read the breach from what it holds → `howto.mechanize-invariants-via-skill-guards`
3. **an alarm?** the bad state can stand with every seat idle, so no verb runs to refuse or to cue → `howto.mechanize-alarms-via-daemons-or-crons`
4. **a hook**, only when none of the three holds it. a Stop hook last of all

## .why a Stop hook is last

- it costs on every stop of every seat, whether the defect is near or not: a process start, a read, and a reply held while it runs
- it fires after the act, so the wrong state already stands; a guard in the verb refuses before it is written
- it rides a wire. a wire absent, renamed, or out of the manifest reads the same as a pass: no refusal, no word. a guard in the verb dies only with the verb
- each one added for one past miss grows the set every seat pays for (`rule.always.mechanize-each-vital-trait-up-the-ladder`)

## .what a cure owes

- the floor: its brief, and its constraint entry where a behavior is constrained, each named in the cure
- a cure that names a hook says, per cheaper rung, why that rung cannot hold it: one line each for the pointer, the guard, and the alarm
- a cure that repairs or adds a Stop guard for an act whose verb could hold a guard moves the cure into that verb, and retires the Stop guard or names why it stays

## .the test

> **does the cure land its floor, and which is the first rung of pointer, guard, alarm, hook that holds it above that floor?**

no floor → add the brief, and the constraint entry where a behavior is constrained. the cure names a cheaper rung → land it there. the cure names a hook → its why per cheaper rung must stand, else walk again.

## .enforcement

- a cure with a mechanism and no brief = **blocker**
- a cure for a constrained behavior with no constraint entry = **blocker**
- a cure that repairs or adds a Stop guard where a guard in the verb of the act would hold = **blocker**
- a cure that names a hook with no why per cheaper rung = **blocker**
- a cure that names an alarm where a pointer or a guard in the verb holds = **nitpick**

## .the peers, no twin

- up: `rule.always.mechanize-each-vital-trait-up-the-ladder`: the climb of each vital trait to wired, and brief before mechanism. this rule is the choice of the rung a cure lands on, above its floor
- the floor: `rule.require.a-constraint-is-paved-under-the-role-its-behavior-constrains`: where a constraint entry sits
- down: `howto.mechanize-via-skill-pointers` (rung 1), `howto.mechanize-invariants-via-skill-guards` (rung 2), `howto.mechanize-alarms-via-daemons-or-crons` (rung 3): how to write each

---

written by human + beaver 🦫
