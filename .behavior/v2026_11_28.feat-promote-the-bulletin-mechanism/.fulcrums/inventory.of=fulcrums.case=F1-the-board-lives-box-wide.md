# F1: the board lives in the repo's main checkout, untracked

## .the fork
- A. the source shape: one file per post under `<main checkout>/.agent/bulletins/`, git-tracked
- B. a box-wide dir: `~/.rhachet/storage/repo=bhuild/role=dispatcher/bulletins/`
- C. the source's place, untracked: `<main checkout>/.agent/.bulletins/`, a dir whose own `.gitignore` is `*`

## .taken: C

## .verdict and why (Q1, settled by research)
- **reach: one repo, as the source has it.** the source board sits in its repo's main checkout, so every worktree of that repo shares it and no other repo sees it. every hook that reads it is wired by a role inside that repo. 66 posts on it today; none needs another repo
- **untracked, so no clock reaches git.** every post carries `said-at`, and `--ttl` writes a clock `expires-at`. A puts a time of day in a tracked file, which the wish forbids and `check.timestamps` halts. C keeps the place and drops it from git: a dir that ignores itself is a home `rule.forbid.timestamps-in-tracked-files` names
- **B had no ground.** an earlier draft cited a prior ask in this repo for a board across repos. a search of every route artifact here finds no such ask: the claim was the driver's, not the wisher's. B also brought two costs C has none of: a `--brief` path from one repo that may be absent in another, and a board per user home rather than per repo
- **the cutover becomes a copy inside one checkout**, `.agent/bulletins/*.md` to `.agent/.bulletins/`, which the repo's own paved file skills reach. so the cutover owes no new verb (Q4)
- `$BULLETIN_DIR` still overrides the dir, as the source's does, for a consumer that wants another reach

## .rework
clean before execution: the dir is one function.

## .confidence: 90%
the reach is the source's own, read from its hooks and its board. the residual: C drops git history of the board, which the source kept as an audit trail. the file itself still names author and said-at; a del leaves no trace.

## .where
`__bulletin_dir` in the source; the same function in the port, with the path changed.
