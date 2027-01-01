# F32 — the case15 journey is asserted by its stable phrases, its lines snapped at the render grain

## .the fork

the ergonomics lane asks for a masked end-to-end snapshot of acceptance [case15], the tether
journey, beside its `toContain` checks.

- **a.** mask the journey's volatile fields and snap it whole
- **b.** keep phrase checks at the acceptance grain; snap each rendered line at its render grain

## .taken — b

- every line case15 prints is snapped where it is rendered, from injected values:
  `asPhoneTextSetOutput.test.ts` (the spooled status), `asPhoneTextGetOutput.test.ts` (the reach
  line, the taken line), `asPhoneDaemonSetOutput.test.ts` (the `exchange:` line). a drift in any of
  their words turns a snapshot red today
- the journey's own output carries five volatile fields at once: minted uuids, aliases, pids, ages,
  and temp paths, across two groves' trees. a mask per field is owed before a snapshot stays still;
  the suite's masks (`asMaskedOfTree`, `asSnapOfStepsWithTextRefs`) cover two of them
- the acceptance checks pin the journey's order and fate (spooled, then taken, said once, mirrored,
  replied), which is what case15 alone can prove

## .rework — clean

add the absent masks and one `toMatchSnapshot` of the assembled journey; no prod code moves.

## .confidence — 65%

the 35% is the rule's own word: a masked live snapshot and a render snapshot are complements, not
substitutes. the call rests on cost, not on the rule.

## .where

- `blackbox/role=dispatcher/skill.phone.acceptance.test.ts` [case15]

## .verdict

reversed to **a** (behavior-intent-coverage nitpick.1 and ergo-friction-hazards nitpick.1, round 2):
the masks owed were one helper, `asMaskedOfJourney` (pid, reach age, temp path), beside the extant
tree and alias masks. case15 now snaps its assembled journey, eight outputs and both said texts,
and keeps its phrase checks for order and fate.
