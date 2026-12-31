# rule.require.ground-each-contract-in-the-extant-domain

> **before the surbehavior's blueprint declares a field, an object, or a shape on another repo's contract, read that repo's domain objects, and name each new field's relation to one that already carries the intent.** a verdict on a crew's fork that adds a field owes the same read.

the blueprint is the one artifact no crew may question: a crew builds what the blueprint names, and its reviewers grade against a wish that quotes the blueprint. so a bolt-on the blueprint declares reaches the sponsor unseen. the shepherd is the only seat that can catch it, and only before it writes the contract.

the general rule is the architect's: a domain addition with no shown relation to an extant domain object is forbidden. this rule keeps the shepherd's half: the contract the blueprint declares, and each verdict that confirms one.

## .how

per field the contract would add, read the target repo's domain objects first, then name one relation:

| relation | the field | the contract |
|---|---|---|
| **merge** | an extant object already carries this intent | the field rides on that object |
| **restate** | an extant field already says it | cut it |
| **derive** | an extant field computes it | derive on read; one owner of the derive |
| **new** | no extant object relates | name the evidence that none does; a new object is an architect call |

say the outcome in the blueprint; name a shape only where the relation is read. never fix a contract "verbatim": it forbids the crew the read the blueprint skipped.

## .the test

> **for each field this contract adds, which extant domain object did I read, and what relation did I name?** cannot answer → the contract is not ready.

## .a case, in sandpine

the blueprint for a lesson-reminders service declared a `source: { for, via, arrival }` record on the reservation contract, named from the wish's words. a sponsor caught it at review: the reservation's event trail already carried who booked, through what, and when. the field was a restate. the shepherd cut it, and the contract rode the extant trail.

## .enforcement

- a contract field in the blueprint with no extant domain object read = **blocker**
- a verdict that confirms a new field with no read = **blocker**
- a contract fixed "verbatim" where the crew could read the domain = **blocker**
- a "new" relation with no evidence that no extant object relates = **nitpick**

## .see also

- `rule.forbid.contracts-unread-against-the-extant-domain` — the clamp
- `rule.require.review-a-pull-against-the-architecture-not-only-the-blueprint` — the same read at first pass
