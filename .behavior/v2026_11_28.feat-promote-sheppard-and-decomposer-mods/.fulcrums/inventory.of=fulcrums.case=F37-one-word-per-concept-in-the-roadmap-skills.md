# F37 — one word per concept in the roadmap skills

## .the fork
keep the source's words, so its live routes read on upgrade, or give each concept one word before the first release.

## .taken
one word each:

| was | is | why |
|---|---|---|
| `tree` of tasks | tasktree | `tree` alone is a worktree (S39) |
| `tasktree.view.*` | `roadmap.render.set`, `roadmap.render.get`, `roadmap.content.vN.json`, `roadmap.template.html`, `roadmap.vN.html` | the page draws a tasktree in time, which is a roadmap (S38); `content` and `template` read as a pair (S36), and `view` added no sense (S33) |
| the init skill, verb first | `decomposition.init`, with the old order as its alias | its peers put the noun first (S31) |
| an entry's `state` | `status` | one word for where an entry stands (S31) |
| a task's `id` | `slug` | we mint `M1.1.2F`, so it is a slug; `exid` names only a key an outside system mints (S26) |
| `codeDone` | `shippable` | the field sits between `started` and `released`, so it is a status too (S27) |
| release gate | shipgate | one gate, one name, with the stem of `shippable` (S27) |
| `blocked`, `at-risk`, `behind:over-plan`, … | `route-blocked`, `shippable-late`, `release-late`, … | each alarm is one noun and one status (S26) |
| plan | roadmap, tasktree, blueprint, or surbehavior | it named four things (S42) |
| part, item, for a unit that ships | task | one unit, one word; a part is a piece inside a task (S42) |
| a pull's `verdict` | `status` | it says where the pull stands (S43) |
| a task's typed `status` text | `status`, computed: queued, started, shippable, released; its words go in `note` | a typed one could disagree with the dates (S43) |
| `done` | `progress.released` | it said the same fact twice (S43) |
| `planned` | `laid` | the word the schedule already uses (S42) |
| `colors.plan` | `colors.ink` | it colors text and edges (S42) |

## .why
no version of these skills has shipped, so a rename is free now and a break later.

## .rework
clean until released. a route already live in the source renames its data files, the `id`, `codeDone`, `state`, `verdict`, and `planned` keys, and the section `## retired ids`, and drops `done` and each task's typed `status`; each old name is refused with its fix (S37), and the pr body lists them.

## .revoke
two-way, though a content file written after release makes a rename a migration.

## .confidence
88%.

## .where
`src/domain.roles/{decomposer,shepherd}/`, the glossary.
