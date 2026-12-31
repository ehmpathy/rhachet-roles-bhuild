# F33 — buffer ranks an alarm and never quiets it

## .the fork
a stall with days to spare: delay its alarm until the buffer is spent, or alarm each day and let buffer set the order.

## .taken
alarm each day, ruled by the wisher (S18):
- `route-blocked`, `route-idle`, `checks-red`, `upstream-stalled`, and the three slips (`start-late`, `shippable-late`, `release-late`) alarm again each day they stand, whether or not another part waits on the task
- the list reads least buffer first; `route-idle`, `upstream-stalled`, and each slip name the buffer left

best-guessed, not ruled: with no buffer left, a tree reads idle 1.5 days past its push date's midnight (noon of the next day), not at the 2-day default. a push date carries no hour, so a limit of 1 would call a push made late last night idle at breakfast.

## .why
a jam seen days ahead is cheapest to clear while the buffer stands. an alarm delayed until none is left wastes the foresight.

## .rework
clean: the key of four alarm kinds, one constant.

## .revoke
two-way: a later version may change the cadence.

## .confidence
settled on the daily alarm; 75% on the 1.5-day limit.

## .where
`roadmap.pulse.alarm.js`, `roadmap.progress.get.js`, `rule.require.rank-a-slip-by-the-buffer-left`, `howto.run-a-shepherd-pulse`.
