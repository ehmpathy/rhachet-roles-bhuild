# rule.require.sweep-old-slugs-on-a-recut

> **when a recut renames, merges, or re-scopes a task, sweep every record that names the old shape:
> issue titles, pull titles and bodies, eco entries. one stale title reads as a live promise.**

## .how

1. list each old slug and each old relation the recut retired (a task slug, "closes when X merges into Y")
2. search the task's repos for them: open issues, open pulls, the eco entries
3. send the coordinator one line per record: the record, the new slug, the new close condition

## .the test

> **"could a reader of any open record still believe the old tasktree?"**

## .the worked case

a sandpine route for board rentals. after a recut made the rentals pull its own task (M1.2.1B), the
wetsuit-inventory issue still said it closed once the rentals pull merged into the lessons pull, and the
rentals pull's body still cited the retired slugs M1.2.1 to M1.2.4. the sponsor found both by hand.

## .enforcement

- a recut with no sweep of the records that name the old shape = **nitpick**
- an open issue whose close condition the recut made false = **blocker**

peer: `rule.forbid.stale-records-after-a-recut` · `rule.forbid.ambiguous-verdicts`
