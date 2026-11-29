# rule.always.mechanize-a-many-unit-operation-before-it-runs

> **an operation over many units, with an order of steps (stop, back up, stop the grove, move), is one verb that runs the whole sequence, idempotent and resumable, built BEFORE the first unit is touched. a brain runs its plan and its apply, never a step by hand.**

## .what

- the shape: units (trees, crews, rows) × an ordered chain of steps, where a later step is safe only if an earlier one held for that unit
- the verb is built first, then run: `<verb> --mode plan` prints every step and every unit and acts on naught; `--mode apply` runs the chain; `--mode resume` picks up after a cut
- the verb holds five traits, each with a test that bites:
  - **one order**: the steps run in the order the safety needs, and each gate reads the state the step before it left (a grove is stopped only after every unit reads backed up; a unit moves only after the grove reads stopped)
  - **stop at the first failure**, and say which step it was, so no later step runs over a miss
  - **idempotent**: a step state file marks each act done; a rerun repeats none and loses none
  - **resumable**: a cut (a dropped ssh, a refused send, a full disk) is picked up from the state, never from a brain's memory of where it was
  - **a record**: each act, notice, and skip is written down, so the report is a read, never a recall
- a unit that cannot take a step (no tree on the grove, no conversation to carry) is **reported, then skipped or allowed by a rule in the verb**, never passed over in silence and never decided by hand
- the seats it touches are told by the verb, before the first unit is touched, by the paved send, with a fallback channel for a seat that refuses it
- a brain that runs a step by hand over the units is the defect. brains in the loop are where losses come from: a step skipped on unit 31, a unit repeated, a grove stopped before the proof, a story of what was done that the units do not bear out

## .why

a run of an ordered chain by hand across dozens of units is a loss in wait. a seat that must empty a grove (stop each crew, back it up, stop the grove, move it) owes the verb first, so that no brain stands in the loop.

## .the test

> **can a brain with a poor memory run this over every unit with `plan`, then `apply`, then `resume` after a cut, and lose no unit?**

no → the verb is owed before the first unit is touched.

## .enforcement

- a many-unit operation with an ordered chain, run by hand a step at a time = **blocker**
- a verb with no plan mode, or one whose plan acts, = **blocker**
- a verb that is not idempotent, or has no resume from its state, = **blocker**
- a unit passed over in silence = **blocker**
- a verb built after its first unit was touched = **nitpick** (build it before the second)

see: `rule.always.mechanize-each-vital-trait-up-the-ladder` · `rule.always.find-the-paved-tactic-first-else-pave-it`

---

written by human + beaver 🦫
