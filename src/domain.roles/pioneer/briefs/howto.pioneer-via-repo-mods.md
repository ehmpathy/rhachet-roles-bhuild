# howto.pioneer-via-repo-mods

## .what

how to pioneer a role an external repo owns, as a mod in `.agent/repo=.mods/`, so the lift into the owner package is a move of the mod's files, never a rewrite. two forms: **extend** a role the package ships, or **propose** a role the package does not ship yet.

source: ehmpathy/rhachet#702, released in rhachet 1.52.0. rhachet 1.51.0 and older hold no mods. the propose form, and a mod's `inits/` and root `tool.yml`, rest on a pnpm patch of rhachet's mod check, upstream at the promote (`rule.always.patch-the-package-when-a-mod-refuses-a-path`).

## .when

| the change | home |
|---|---|
| a brief, skill, init, or tool file of a role a package ships | **an extend mod** (this howto) |
| a new role whose owner is an external repo with an installed package | **a propose mod** (this howto, `.the propose form`) |
| a new role with no external owner, this repo's own | a `.this` role (`howto.pioneer-a-role-via-symlink`) |
| a `hooks.yml` or `keyrack.yml` of any role (or a readme, in an extend) | no mod: a `.this` role of its own slug, or up-tree |

## .the propose form

a mod whose `of: <repo>/<new-role>@<version>` names an installed package (`node_modules/rhachet-roles-<repo>`) whose `rhachet.repo.yml` ships no `<new-role>`.

- **every file is an add**: briefs/**, skills/**, inits/**, the root `tool.yml`, and `readme.md`. no shadow and no mod `not`: naught is published to shadow or remove
- **the `boot.yml` is the role's own spec**: `budget:`, `say`, `ref` and `not` are the new role's, exactly as a `.this` role writes them; `not` drops a file from the payload, never from the role
- **the render** (`rhx init --hooks`) links `.agent/repo=<repo>/role=<new-role>/`: kind dirs of per-file links into the mod, `boot.yml` a link to the mod spec, and a `.modded.json` that marks the view `proposal: true`. the role then enrolls and boots as `<repo>/<new-role>`, and is never relinked nor hook-loaded from the package registry
- **the pin pesters** as an extend's does: a package bump past `@<version>` names the mod at upgrade, boot, and stop
- **a delete of the mod dir** and a render remove the proposed role dir whole
- **refused, each with its fix**: a package that is not installed (`pnpm add -D rhachet-roles-<repo>`); a role name the package ships (that is an extend: link it, `rhx init --roles <repo>/<role>`); a malformed `of:` (`of: <repo>/<role>@<version>`); a `hooks.yml` or `keyrack.yml`
- **the lift**: move the mod's files to `src/domain.roles/<new-role>/` of the owner repo (the paths the role dir holds), add the role to its registry, then delete the mod and bump the pin

## .what a mod does today

the mod dir is `.agent/repo=.mods/role=<role>/`, one `boot.yml` plus the files. the next render shows every clone of the role the modded role.

| act | how | refused when |
|---|---|---|
| **shadow a brief or skill** | a file at the path the role holds (`briefs/…`, `skills/…`, relative to the role dir) replaces the published file whole | never. a shadowed `.md` drops its published `.md.min`; ship your own `.md.min` beside it, or the notice names the drop |
| **add a brief or skill** | a file at a new path, said by a `say:` or `ref:` glob of the mod `boot.yml` | no glob names it: a typo is never read as an add; the refusal names the nearest held path |
| **`not` a brief or skill** | a `not:` glob of the mod `boot.yml` removes each held path it matches | the glob matches no held file, or matches a path the mod also shadows or adds |
| **mod a hook skill** | shadow the skill file the hook invokes; the hook keeps its command | a `not` of a skill a role hook invokes is refused at render, and the refusal offers the shadow |
| **add or shadow an init, a root `tool.yml`** | a file under `inits/`, or the tool file at the mod root; no say owed (rests on the pnpm patch) | never |
| **mod a `hooks.yml`, readme, `keyrack.yml`** | not supported | refused loud: out of scope |

other shape rules:
- the key is the path relative to the role dir, never the file name
- `boot.yml` is the role's own schema (`always`, `subject.<slug>`, each with `briefs` and `skills`, each with `say`, `ref`, `not`), plus a required `of:` key; in an extend, a `budget:` or `inherit:` key is refused (a proposal keeps both: its spec is the role's)
- `of: <repo>/<role>[@<version>]`; a bare slug two repos ship is refused, and the refusal names each `repo/role` to pin; an `of:` of a `.this` role is refused (edit that role in place)
- a mod of a subject-mode role names only subjects its role declares
- a shadow skill runs from the modded view, so its sourced peers sit beside it, and a published skill that sources a peer the mod shadows reads the shadow
- a refused mod fails only the actors that carry its role; `rhx init` renders every actor and then exits 2 naming each refusal

## .version pester and stale view

- **pin**: `of: bhrain/learner@0.42.4`. once the installed role differs from the pin, `rhx upgrade` names the role, both versions, each mod file to re-read, and the fix; each boot names the drift in its mod notice; every stop in the repo holds (exit 2) until the pin moves. no `@version`, no pester
- **stale view**: a mod file added, renamed, or removed, a mod dir added or deleted, each leave the rendered view stale. a boot of a stale view exits 2 and names `rhx init --hooks`. the boot writes no file. an edit of a shadow's content is live at once
- **removed upstream path**: a mod file at a path the role no longer holds is refused like a typo, and the upgrade names it under `a mod no longer applies`
- **the budget** is the role's: it caps the modded payload. a mod that adds `say:` briefs to a role near its cap breaches it. a linked role's breach warns on the boot; a `.this` role's halts it. demote an upstream `say` to `ref` in the mod to make room
- **visibility**: the boot opens a role with `<mod of=…>` and counts, each modded resource carries `mod="shadow"` or `mod="add"`, and `rhx roles cost --all` marks the role `[~] modded · N shadow · N add · N not`

## .the steps

1. **name the owner** — the package role the piece belongs to, and its installed version (`rhx roles cost --all` lists the linked roles)
2. **write the mod** — the files at their final paths in the owner role, under `.agent/repo=.mods/role=<role>/`:
   ```yaml
   # .agent/repo=.mods/role=learner/boot.yml
   of: bhrain/learner@0.42.4

   always:
     briefs:
       say:
         - briefs/rule.always.reflect-seven-deep-seven-wide.md.min
       ref:
         - briefs/rule.always.take-a-walk-on-a-long-run.md
     skills:
       say:
         - skills/learn.via.reflect.sh
   ```
3. **render** — `rhx init --hooks`; then read the clone's boot: the notice, the tags, the counts
4. **prove it** — a clone that enrolls the role boots the briefs it booted before; `rhx roles cost --all` marks the role `[~] modded`; the skill runs by `rhx <skill>`
5. **journal it** — one row per move in your repo's own `journal.of=repo-mods._.md`, with the surprise and the next seam
6. **lift** — `howto.promote-a-pioneered-path`: the absorb task carries the mod's files at the paths the owner role holds; the files move, and the review of the mechanism is the only rewrite owed

## .what a mod cannot do yet

| gap | today's path |
|---|---|
| a `hooks.yml`, an extend's readme, or a `keyrack.yml` | the hook rides the mod's `tool.yml` and `inits/`; a `keyrack.yml` stays in a `.this` role of its own slug, or goes up-tree (ehmpathy/rhachet#777, a native opt-in role hook, is the nearest open task) |
| a skill change by diff | a shadow is the whole file, so upstream fixes to the unchanged lines stop arriving until a human re-reads at the pester. for a few lines, a pnpm patch of the package in the tree that needs it still serves (`rule.always.pioneer-in-tree-or-promote-up-tree`). the task to teach rhachet a patch mod, re-applied at link time and refused when stale, is dispatched to ehmpathy/rhachet |
| a mod over a role that two repos ship under one slug | pin it: `of: <repo>/<role>` |

## .what never happens

- a mod of a role the installed rhachet does not carry: the older rhachet ignores the mod dir, and the clone boots no change
- a same-slug `.this` role beside a package role, to extend it: both boot, apart, so the clone reads two learners
- a mod whose `of:` carries no version pin where the role moves often
- a new role with an external owner pioneered in `.this`: it boots as `.this/<role>`, so its lift rewrites its coordinates; propose it as `<owner>/<role>` instead

---

written by human + beaver 🦫
