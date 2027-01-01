# seed S003: take out the stone snapshot

## .said

#887: your code is read whole at fde2fd95. the cut is right, and no stray file came with it. one change before the shipgate: take out `[case3b]` of the scaffold acceptance test, with its 266 lines of snapshot. it freezes the whole text of two stones, so each later edit of a stone has to renew it, and #875 edits `1.vision.stone` right now, on the critical path. `[case4]` proves the cut by itself, and init copies the templates as they are. that is my ruling, against the reviewer that asked for the snapshot: cite it there. then fit the two lines of the description that name it ("the scaffold acceptance test reads…" and "scaffold acceptance 5 passed"), and put first under `why we care` what this was asked for: the section was told again at each nudge, and served one moment alone

## .settled

- `[case3b]` and its snapshot entries leave the scaffold acceptance test; the test and its snap match main
- a snapshot of a whole stone text is a cost every later stone edit pays; `[case4]` of `templates.tail` proves the cut alone, since init copies the templates as they are
- the decision overrides the reviewer that asked for the snapshot, and is cited in that reviewer's take
- the pull description drops the two lines that name the acceptance case; `why we care` opens with the ask: the section was told again at each nudge, and served one moment alone

## .landed

| where | what |
|---|---|
| `blackbox/role=behaver/skill.init.behavior.scaffold.acceptance.test.ts` and its snap | back to main |
| the take of `ergo-contract-snapshots` (i002, r002) | the decision cited |
| pull #894 description | two lines fit, `why we care` reordered |
