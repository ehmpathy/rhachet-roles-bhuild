# F27 — the bound gives no notice before it bites

- **the fork**: under 30 min the stop line is the stock line and the push output says naught of the bound, so the first notice is the exit 2 at minute 31 (r10.nitpick.4, r10 push-output nitpick, i004). options: (a) a hint on the stock line or the push output (`blocks the stop at 30 min`) · (b) the stock line byte for byte under the bound, as the vision's case=4 sets
- **taken**: (b). the hook's first guarantee is the stock bytes (suite cases 1–4 assert byte equality with `get --when hook.onStop`); a hint breaks that contract for every consumer that reads the line. the push output is not changed by this pr. the cli help names the bound (`a record past the 30 min stop bound…`)
- **rework**: clean — one segment in the stock line, or one line in the push output
- **confidence**: 80%
- **where**: item 35, `stop.radio-held-reminder.sh`, `asRadioHeldOutput.ts`
- **verdict**: —
