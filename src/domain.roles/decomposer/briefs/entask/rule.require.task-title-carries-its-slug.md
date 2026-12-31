# rule.require.task-title-carries-its-slug

> **every dispatched task's title opens with its slug in brackets: `[M2.1.1F] the prerendered
> forecast widget`.** the slug is the one key that joins a roadmap task to its issue, its radio record,
> its tree, and its pull.

## .why

a dispatched task outlives the roadmap's draft. the roadmap is recut, renumbered, and versioned;
the issue and the radio record keep whatever title they were pushed with. with no shared key, a
reader joins the two by guess, and a recut leaves dead dispatches nobody can find.

## .how

- title: `[M$N.$M.$O[FB]] <the task's title, as in the tasktree>`
- the pull and the tree branch carry the same slug in their title
- the roadmap's task section links the dispatch (issue number or radio uuid); the dispatch's title
  links back by its slug
- a recut that renames a task renames its dispatch's title in the same change
- a cut task's dispatch is dropped (if kept back) or closed (if filed), with the seed that cut it as its why

## .the test

> **"can a reader find every dispatch of this tasktree with one search for `[M`, and does each slug
> match a task in the latest tasktree?"**

## .enforcement

- a dispatch with no `[M…]` slug in its title = **blocker**
- a dispatch whose slug names no task in the latest tasktree, left open = **blocker**

## .see also

- `rule.require.task-slugs-by-milestone` — the slug itself
- `rule.forbid.dispatch-titles-without-slugs` — the forbid peer
- `rule.forbid.incompliant-tasks` — a recut leaves no old slug in a reference

the case that earned it: radio records kept back from dispatch still carried the retired `T##` slugs
after the tasktree was recut.
