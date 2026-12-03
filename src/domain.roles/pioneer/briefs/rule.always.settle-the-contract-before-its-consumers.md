# rule.always.settle-the-contract-before-its-consumers

> **settle the shape of a new contract, and the words it uses, before any part reads or writes it.** each consumer built on an unsettled contract multiplies the cost of its next change.

a contract here = any shape another part will read: a file format, a key, a flag, a verb, an output, a term.

## .the test

before the first reader or writer: **could I write the contract down whole, and does each of its words already mean one concept in this repo?**

- the shape: every key, section, and required value, written once
- the words: each term checked against the vocabulary in use (domain terms, the extant contracts); a new word for an old concept, or an old word for a new one, is settled first
- then the readers

## .why

a change to a contract after N readers exist is N edits, N tests, and N chances to miss one. the same change before the first reader is one edit.

## .enforcement

- a reader or writer built on a contract whose shape is still open = **blocker**
- a contract term that is a synonym of an extant term, or an overload of one = **blocker**

## .see also

- `catalog.of=pavement-preflight._.md`, the six questions this rule answers one of
- `rule.require.enumerate-before-you-name` (bhrain/learner)

---

written by human + beaver 🦫
