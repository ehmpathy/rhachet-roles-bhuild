# rule.forbid.a-path-claimed-by-two-owners

## .what

a path is owned by version control or by a link tool, never both unstated.

a verb that writes a path reads its kind first. it refuses a kind it does not own.

a tool that makes a dual claim states it where the other owner reads it: e.g. a per-tree list of tracked paths held as links, which each restore verb reads.

## .why

version control owns a tracked path as content. a link tool owns the same path as a pointer to one live copy. each tool holds the precondition of its own world as an unstated belief.

a path that sits in both worlds breaks each verb that restores tracked state. such a verb writes through the link and turns the live copy into stale bytes.

a cure of the instance leaves the dual claim in place; the next verb meets it again.

one owner per path is not the full law. a link to a tracked dir is a common shape. the shape stands only where each verb that writes the path reads its kind first, and the claim is stated where both owners read it.

## .the test

before a verb writes a path, ask three questions:

1. did this verb read the kind of the path, and of each parent, with lstat?
2. does this verb own that kind?
3. if the path has two owners, is the claim stated where this verb reads it?

one no is a breach.

## .the cues

| when... | then... |
| --- | --- |
| a verb restores tracked bytes to a path (checkout, restore, reset, set-aside) | read the kind of the path and each parent first; refuse a link, exit 2, before any write |
| a path under a link shows as deleted in git status | treat it as a kind mismatch, not as plain dirt |
| a tool links a path that head tracks | keep the link, and state the claim where each restore verb reads it |
| a verb meets a path the claim list names | refuse, name the cause (a tracked path held as a link), and name the fix |
| a tool turns a link into a real dir or the reverse | open an incident; a silent cure hides the class |
| a guard checks an exclude entry | an exclude hides only untracked paths; it never guards a tracked one |
| a suite for a restore verb runs in a plain temp repo | add a case with a tracked path held as a link |
| a verb refuses late, after it wrote | move the kind check ahead of the first write |

## .enforcement

- a verb that restores tracked state through a link with no kind read = **blocker**
- a dual claim left unstated = **blocker**
- a guard that reads the exclude file as proof of an untracked path = **nitpick**

## .see also

- `rule.always.mechanize-each-vital-trait-up-the-ladder`
- `rule.forbid.rewrite-the-tree-your-runtime-lives-in` — the tree a restore can cut a runtime off from

---

written by human + beaver 🦫
