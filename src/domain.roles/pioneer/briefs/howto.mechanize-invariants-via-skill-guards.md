# howto.mechanize-invariants-via-skill-guards

> **a skill guard is a check inside the skill that performs an act, which refuses the act when it would break an invariant. it runs at the one door the act goes through, so it is the cheap and best rung for an invariant on that act: no hook, no brain, no timer. it refuses before any write, prints the fix, and owes a red-then-green test.**

## .what a skill guard is

- a few lines near the top of the verb that performs the act, after its args parse and before its first gate, read of a grove, or write
- it reads only what the verb already holds: its args, and at most one cheap record (a ledger row, a file)
- on a breach: exit 2, a `ConstraintError` header, what was refused and why, and the exact retry as a call a seat can paste
- on a pass: it says naught, and the verb runs as before

## .why it is the cheap and best rung

| rung | its cost | where it fires |
|---|---|---|
| a brief | a brain must recall it | wherever a seat remembers |
| a pointer | a line of output | after the act, as a cue |
| a skill guard | a few lines, no process of its own | at the act, before any write |
| a hook | a process per tool call, a wire to keep alive | at every tool call, on every seat |
| an alarm | a timer, a price per tick | after the bad state stands |

- the act goes through the verb, so the guard sees every instance of it, and no seat can skip it by a lapse of memory
- it refuses before the write, so there is no wrong state to clean up
- it names the fix, so the cost of a refusal is one retry
- it reaches a seat booted before the brief landed: the seat runs the verb, so it meets the guard

## .when it fits

- the invariant is on one act, and that act has one door: a verb every path calls (a sprout, a hire, a land)
- the breach is visible from the verb's own args or one cheap record
- the fix is one the seat can run at once

## .when it does not

- many doors can break the invariant (a state any of five verbs can write, or a hand edit): a guard at one door leaves four open. put a check at each door, or a read of the state itself (`howto.pioneer-a-guarantee`, its check move; `howto.mechanize-alarms-via-daemons-or-crons` for a state that goes bad while no verb runs)
- the breach needs judgment, not a read: a guard that guesses refuses good acts. leave it to the brain, with a pointer
- the guard would need a slow read (a fleet sweep, an ssh per grove): price it first, or read the state elsewhere

## .how to write one

1. **find the door.** the verb that performs the act, and every caller that reaches it. a guard in a wrapper beside the door is a guard with a door beside it
2. **put it first.** after the args parse, before any gate, read of a grove, or write. a refusal leaves naught behind
3. **read the fewest facts.** the args, then at most one record. read the raw record, not a value a helper fills with a default
4. **refuse loud, name the fix.** exit 2, a `ConstraintError`, the breach, the retry call with the args the seat gave
5. **admit every live shape.** read the records that stand today before the guard lands; a guard that refuses a live, sound shape breaks the fleet
6. **red then green.** a clamp beside the skill: run it on the old bytes (red on the new cases), land the guard, run it again (green). keep a case for each live shape it must admit
7. **no silent default beside it.** where the act turns on a choice, the choice is required (`rule.forbid.a-silent-default-on-a-choice-that-shapes-the-outcome`)

## .the test

> **does every path to this act pass one verb, and can that verb read the breach from what it holds?**

yes → a skill guard in that verb. no → a check at each door, or a read of the state.

## .the peers, no twin

- `rule.always.mechanize-each-vital-trait-up-the-ladder`: the climb of any trait. a skill guard is its refusal rung, placed in the verb
- `rule.require.choose-the-cheapest-rung-that-holds-the-cure`: the order a cure walks, floor first, then pointer, guard, alarm, and a Stop hook last. a guard is rung 2, and a Stop guard where it holds is a blocker
- `howto.mechanize-via-skill-pointers`: the rung below. a pointer informs after the act; a guard refuses at it
- `howto.mechanize-alarms-via-daemons-or-crons`: the rung for a state that goes bad while no verb runs
- `howto.pioneer-a-guarantee`: a promise and the check that reads the world against it
- `rule.forbid.a-silent-default-on-a-choice-that-shapes-the-outcome`: the default a guard must not hide behind
- `rule.require.prove-a-guard-against-the-guards-that-judge-its-next-act`: the retry a guard prints must itself pass the guards that judge it
- `rule.require.a-clamp-ships-with-its-patch`: the clamp derives its cases from disk, and a test runs each printed remedy
- `rule.require.a-refusal-names-its-class-and-stays-lean`: the refusal names the class and its paved homes, and is bounded

---

written by human + beaver 🦫
