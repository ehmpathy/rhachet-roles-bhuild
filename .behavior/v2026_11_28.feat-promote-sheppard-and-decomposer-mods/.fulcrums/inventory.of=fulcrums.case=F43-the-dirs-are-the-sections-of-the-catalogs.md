# F43 — the dirs are the sections of the catalogs

## .the fork
the wisher ruled that briefs and skills nest in subdirs, as the tree drawn for them shows (S73). which cut the dirs take, and what sits outside it, was left open.

## .taken
- shepherd briefs: one dir per subdomain, one subdir per section of its catalog. two dirs lie outside the three: `seat/` (who the shepherd is) and `roadmap/` (how the roadmap is drawn and pulsed)
- shepherd skills: `behavior/`, and `roadmap/{progress,pulse,render,brand}/`; what two or more of them share sits at `roadmap/`
- decomposer briefs: `seam/`, and `entask/{task,order,slug,screen,direction,milestone}/`
- decomposer skills stay flat: it is one skill and its alias
- a clamp in `rulePairs` reds when a rule sits outside the dir its catalog files it under

## .why
the catalogs already named the cut, so a dir per section gives a reader one tree, not two. a skill runs by its name alone, so no caller sees the move.

## .rework
clean: a move and its path refs, each clamped by a test.

## .revoke
two-way: a consumer reaches a brief by its role's boot, never by a path it wrote.

## .confidence
85%: `seat/`, `roadmap/`, and `seam/` are the guesses.

## .where
`src/domain.roles/{shepherd,decomposer}/`.
