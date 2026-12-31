# rule.forbid.review-a-task-in-isolation

> **never pass a pull as aligned on its own task alone, where it names what another task names.**

| 👎 forbidden | 👍 instead |
|---|---|
| "aligned with its task" while a shared url, route, or key goes unread | read the other task's half first |
| a mismatch at a seam left for the second pull to catch | name it on the first pull, with which side moves |

the shape it catches, first seen in a `sandpine/svc-lessons` route,
`.behavior/v2026_12_01.feat-lesson-reminders/`: one task's canonical named a url that another
task's page did not name itself; each task's own review passed it.

## .enforcement

- a pull passed aligned with an unread seam that differs = **blocker**

peer: `rule.require.review-the-seams-between-tasks`
