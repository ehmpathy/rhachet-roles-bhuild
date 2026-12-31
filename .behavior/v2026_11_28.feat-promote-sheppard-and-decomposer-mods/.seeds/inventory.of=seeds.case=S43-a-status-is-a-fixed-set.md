# S43 — a status is a fixed set

## .said

the wisher replied to three numbered findings:

> what? 3. A task's status is free text, while a route's is a fixed set. ; why wouldn't it be a fixed set. ;;; that sounds good; 4. A pull's status is called verdict.; ;;; ok, how do we fix? 5. done repeats released and a merged pull.

then, once the fixes were laid out:

> ok yeah fix it

## .settled

- a task's `status` is `queued`, `started`, `shippable`, or `released`, computed from its progress
- words of its own go in `note`
- a pull's `verdict` is its `status`
- `done` goes; `progress.released` says it

## .landed

| where | what |
|---|---|
| `src/domain.roles/shepherd/skills/roadmap.progress.get.js` | `getTaskStatus`, `getOldKeyFault` |
| `src/domain.roles/shepherd/briefs/howto.render-a-roadmap.md` | the content shape |
| fulcrum F37 | the renames |
