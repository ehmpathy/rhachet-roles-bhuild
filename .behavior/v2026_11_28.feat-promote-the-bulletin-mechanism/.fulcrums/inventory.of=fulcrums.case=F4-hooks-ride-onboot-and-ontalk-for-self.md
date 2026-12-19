# F4: the dispatcher hooks ride onBoot + onTalk, for `@all`; a role reads its own tag in its own hook

## .the fork
- which events: Stop (the name `hook.onStop` suggests) vs onTalk (UserPromptSubmit, where the source actually wires it)
- which tag: a new `--for @self` that the seat derives from its tree's role links, or a fixed tag per hook

## .taken
- **events:** onBoot (the whole board) and onTalk (new posts). the source wires its "onStop" form to UserPromptSubmit, because Stop stdout at exit 0 never reaches the brain and the mark would burn a post no one read. `--when hook.onTalk` is the true name; `hook.onStop` stays an alias, so no source caller breaks
- **tag:** a fixed tag per hook, as the source does. the dispatcher's two hooks read `--for @all`. a role that wants its own tag wires its own hook, `rhx bulletin get --for role=<slug> --when hook.onTalk`, in that role, as the source's director role does today. no `@self`

## .verdict and why (Q2, settled by research)
- **the source reads one fixed tag per hook, in the role that reads it.** every hook that reads the source board, across its init and its tests, is `--for role=director`, wired by the director role itself. the read found no other tag in any hook
- **the board's own tags agree.** of 66 posts today: 55 `role=director`, 10 `@all`, 1 `role=delegate`, which no hook reads. so a tag is read only where a role wires a hook for it
- **`@self` was a new mechanism the source never needed,** and it over-reached: a crew tree links every crew member's roles, and rhachet names no clone's own roles. the fixed tag is the simplest path and reads exactly what it says
- **one mark per clone, so two hooks show a post once.** a clone that runs the dispatcher's `@all` hook and its role's own hook would, under a mark per tag, see an `@all` post twice. F3 keys the mark by the clone alone, so a post seen through either hook is seen. if rhachet runs the two hooks of one prompt at once, both may read the mark before either writes it; A7 owes that read in execution

## .rework
clean: the hook commands, and the doc that tells a role how to wire its tag.

## .confidence: 85%
the shape is the source's own. the residual is the concurrent-hook read in A7.

## .where
`src/domain.roles/dispatcher/getDispatcherRole.ts` hooks; the readme's "subscribe a role" note.
