# howto.pioneer-a-role-via-symlink

## .what

how to grow a new role before it is released: one source at the main checkout, linked whole into
every tree that boots it.

🟡 this is the path of a **new** role. a change to a role a package already ships is a mod in
`.agent/repo=.mods/` (`howto.pioneer-via-repo-mods`), never a `.this` role of the same slug: since
rhachet 1.52.0 a same-slug `.this` role boots beside the package role, as a second role.

## .why a link, never a copy

a copy forks the role the moment it is made; each tree then drifts, and a lesson learned in one
tree never reaches the next. a link keeps one source: a brief written through any link lands in
the one dir every tree reads.

## .the steps

1. **scaffold it at the root** — create `.agent/repo=.this/role=<role>/` in the main checkout,
   with a `boot.yml` (a role with no `boot.yml` boots naught)
2. **link it into this tree** — one link to the whole dir, kept out of git:
   ```sh
   ln -sfn <main>/.agent/repo=.this/role=<role> .agent/repo=.this/role=<role>
   ```
   (a repo that enrolls the ehmpathy mechanic has a paved verb for this, `symlink`, with a relative mode)
3. **write its briefs through the link** — the path in this tree, never the main path
   - a new skill `.sh` lands with no exec bit, and rhx exits 126 on it. give it the bit at once,
     through the link path, before the first run
4. **enroll each tree** — make the same link in each tree, through a seat that may write there;
   then add `+<role>` to each seat's enroll roles, so its next boot loads the role
5. **announce pioneer mode** — post a bulletin: the role is live, where it lives, and that seats
   may add briefs to it directly through the link, under the rules of the road
6. **teach new trees** — make the verb that births a tree link the role too

## .the laws of the link

| when… | then… |
|---|---|
| you link the role | the whole dir, never per file. keep the link out of git via the per-tree exclude, never the shared one |
| you remove a link | `unlink <path>`, never `rm -r <path>/`: the slash follows the link and deletes the source |
| a skill of the role sources a lib | `readlink -f` to the real lib, so the path holds through the link |
| the role holds a fact of one goal | it goes in the route, never in the role: a whole-dir link reaches every tree. the dir holds only role-generic content |
| you install, ship, or overlay | never write over a role dir a tree tracks; ship only the untracked parts; cleanup deletes only what the step wrote |
| the role is ready to track | track it early. cure the ignore at its source with a tracked negation; screen for secrets and home-dir paths first; never a blanket add |
| the role is tracked | a linked tree reads it as deleted: skip-worktree on relink, or drop the link |
| an edit goes through a link that many trees share | it reaches every consumer at once. land it only with its clamp shown red, then green |
| an edit through the link needs the owner's review | keep the link; put each write in a tree with its own pr from the start. cut a backlog from the live pile; never rebase a stale slice |
| the seat edits through a link | list the role's real dir as an extra work dir, so no edit stops at a prompt |
| the install is done | prove the role booted: read the seat's first turn for the identity brief. read back each linked `boot.yml`, and compare the hooks it declares to the hooks wired. a link that exists proves naught |

## .the worked cases

| role | how it was pioneered |
|---|---|
| a lead seat's role | grown at the root, linked into every lead tree; a pioneer-mode bulletin invited each lead seat to add briefs through the link |
| this delegate role | scaffolded at the root, written through the link, linked into each lead tree via its observer seat, and wired into the tree-birth verb |

## .the promotion path

the root dir is the seam. once the role is proven, its owner repo absorbs it as a released role
package, the trees enroll it from that package, and the root dir and its links are retired
(`howto.promote-a-pioneered-path`).

---

written by human + beaver 🦫
