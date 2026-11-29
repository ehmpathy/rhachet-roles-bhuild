# F3: a seat is a clone

## .the fork
- A. the source: seat = tree + tag, mark at `<tree>/.agent/.bulletin/seen.<tag>`
- B. seat = clone serial + tag
- C. seat = clone serial alone when `RHACHET_CLONE_SERIAL` is set, mark at `<tree>/.agent/.bulletin/seen.<serial>`; tree + tag when it is not

## .taken: C
- a tree here runs a crew (`define.grains.grove-tree-clone`); under A the first clone to prompt marks a post seen for every clone in the tree
- a clone may run two hooks of two tags (the dispatcher's `@all`, its role's own, per F4). under B it would see an `@all` post once per hook. "this clone saw this post" is one fact, so one mark per clone
- `phone.notifications` already keys a clone by that env var
- the fallback keeps the source behavior for a human shell, so no source test changes its sense

## .rework
clean: one function (`getBulletinSeenPath`).

## .confidence: 85%
the residual: two hooks of one prompt, run at once, may both read the mark before either writes it (A7).

## .where
`__seen_file` in the source; the port's seen-mark path.
