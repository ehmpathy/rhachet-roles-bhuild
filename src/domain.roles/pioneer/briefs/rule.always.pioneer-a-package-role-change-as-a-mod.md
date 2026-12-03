# rule.always.pioneer-a-package-role-change-as-a-mod

> **a role an external repo owns is pioneered as a mod in `.agent/repo=.mods/role=<role>/`, in one of two forms: EXTEND a role its package ships, or PROPOSE a role its package does not ship yet. a `.this` role is only for a role with no external owner. never a same-slug `.this` role, never a copy.**

a mod is the overlay of ehmpathy/rhachet#702 (released in rhachet 1.52.0); the propose form rests on a pnpm patch of rhachet's mod check, upstream at the promote. it changes or adds a role the repo consumes with no release of the owner's package, and the lift into the owner package is a move of the mod's files to the same paths.

## .the two forms

| form | when | `of:` | what the files are |
|---|---|---|---|
| **extend** | the installed package of `<repo>` ships `<role>` (it is in its `rhachet.repo.yml`, linked under `.agent/repo=<repo>/`) | `of: <repo>/<role>@<installed version>` | a file at a held path is a **shadow**; a file at a new path is an **add**, said by a `say:` or `ref:` glob; a `not:` glob **removes** a held file. no `budget:` key |
| **propose** | the package of `<repo>` is installed but ships no `<role>`, and `<repo>` is the role's owner | `of: <repo>/<new-role>@<installed version>` | the role's whole tree: every file is an **add**, no say owed; the `boot.yml` is the new role's own spec (`budget:`, `say`, `ref`, `not` all its own). the render links it as `.agent/repo=<repo>/role=<new-role>/`; it enrolls and boots as `<repo>/<new-role>` |

## .the cues

| when… | then… |
|---|---|
| a pioneered brief or skill extends a role a package ships (bhrain learner, driver, librarian, reviewer · ehmpathy mechanic, architect · ghlitch operator, observer · bhuild dispatcher) | **extend**: write it as a mod of that role |
| a new role has an external owner whose package does not ship it yet | **propose**: the whole role as a mod with `of: <owner>/<new-role>@<version>`, never a `.this` role |
| a new role has no external owner (this repo's own) | a `.this` role (`howto.pioneer-a-role-via-symlink`) |
| you write the mod `boot.yml` | pin `@<installed version>`: `rhx upgrade`, the boot, and every stop name the mod files to re-read once the package moves (both forms) |
| a mod file is added, renamed, or removed | run `rhx init --hooks` to re-render the view; a stale view fails the boot. an edit of a file's content needs no render |
| the change is a `hooks.yml` or a `keyrack.yml` (or a readme, in an extend) | a mod refuses it: a `.this` role of its own slug, or up-tree. briefs, skills, `inits/` and the root `tool.yml` are held by both forms; a proposal may hold its `readme.md` |
| a refusal: the package is not installed, the role is one the package ships (an extend, so link it first), or the `of:` is malformed | each names its fix; read it, never route around it into `.this` |
| the installed rhachet is older than 1.52.0 | no mods yet. write the files in a `.this` role in the mod's shape (same relative paths, a mod-shaped `boot.yml`), and move them into `repo=.mods` on the upgrade |
| a mod check refuses a path the pioneer needs (`inits/`, `tool.yml`) | patch that check (`rule.always.patch-the-package-when-a-mod-refuses-a-path`); never a `.this` role |
| the mod earned its keep | lift: move its files to the same paths in the owner repo's role, dispatch the absorb task, then delete the mod file and bump the pin once the release lands |

## .why

a `.this` role of a package role's slug is a second role, not an override: since rhachet 1.52.0 both boot, apart. a copy forks the role and every upstream fix stops to arrive. a mod keeps one role, tags each change as a mod, and pesters when the role moves. a new role with an external owner, put in `.this`, sits under the wrong repo: its promotion is a rewrite of its coordinates, never a move; a proposal already sits at `<owner>/<role>`.

## .enforcement

- a same-slug `.this` role that extends a package role, written where the installed rhachet carries mods = **blocker**
- a new role with an external owner pioneered as a `.this` role, where the installed rhachet carries the propose form = **blocker**
- a copy of a package role file outside `repo=.mods` = **blocker**
- a mod `boot.yml` with no `of:` version pin = **nitpick** (no pester)

how: `howto.pioneer-via-repo-mods.md` · peer: `rule.always.pioneer-in-tree-or-promote-up-tree.md`

---

written by human + beaver 🦫
