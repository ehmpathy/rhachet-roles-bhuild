# F19 · one phone daemon per grove, in this ship, with the git.pull.watch cures

- **fork**: keep one daemon per tree, and defer a merge · one phone daemon per grove now, the host each adapter receiver plugs into
- **taken**: one per grove, now. the wish's "clone to clone unchanged" binds what a seat sees, not the mechanism behind it
- **the shape**: version takeover (one per grove); a registry of trees (by a send's wake) and, once one ships, adapter receivers (by the `adapt=` contacts); one pass per tick across every registered inbox, no fork per tick; a doubled backoff on faults; tokens read once per process; exit when naught is registered for the idle span or its own dir is gone; each `clone say` run from the tree it serves
- **why**: the `git.pull.watch` daemon stacked one per version and one per pr, and forked per tick (rhachet-roles-ehmpathy #1563, #1411, #1451, #1389, #1536). the per-tree phone daemon is the same shape at smaller scale, and the receivers need one host per grove regardless
- **the risk**: `genPhoneDaemon.ts:56` runs the daemon in the tree it serves, since `clone say` targets that tree. a grove daemon must say from each tree's dir; the first check at execution
- **rework**: dirty once built: callers of `phone.daemon` and the wake path harden on it. so settled before the blueprint
- **confidence**: 80%
- **where**: the vision's `.one phone daemon per grove`
- **verdict**: settled by the wisher (S12): fix it right, in this ship
