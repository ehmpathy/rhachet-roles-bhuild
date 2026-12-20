# F31 — the exchange's log lines stay inline templates

## .the fork

the decomposition lane asks that each of ~14 log lines in the exchange orchestrators be extracted
to a named `as*` transformer.

- **a.** extract each, six or more new transformer files
- **b.** keep each as one inline template at the event it reports; extract only a line with logic

## .taken — b

- each line is one template with the values it names, read at the point the event occurs; a reader
  of the loop sees what the log will say right where it says it. extraction would move the words
  away from the event and add a file per line with one caller each
- the one line with real logic, the catch-up tally (plural, a list of parts), is already extracted
  (`asOpenLogLine`), as is the unreadable-entry path (`asPhoneSpoolEntryHint`)
- the decode-friction lane, whose rule this is, approved the same files with no blocker
- the arithmetic the reviewer names (`Math.round(ms / 1000)`) is the one piece a reader must decode;
  it occurs twice

## .rework — clean

extract the lines; no behavior moves.

## .confidence — 70%

the 30% is that the wisher reads the two `Math.round` sites as decode-friction worth a transformer.

## .where

- `src/domain.operations/phone/exchange/runPhoneTether.ts`
- `src/domain.operations/phone/exchange/runPhoneExchange.ts`
- `src/domain.operations/phone/exchange/setPhoneExchangeTethers.ts`

## .verdict

reversed, to neither a nor b: one transformer, `asPhoneExchangeLogLine`, takes a discriminated
event and owns every line (ergo-friction-hazards blocker.4, round 2). the cost named under b, a
file per line with one caller each, does not arise, and the case the ergonomics lane made outranks
it: the exchange log is what a human reads once `phone.daemon set` names it after a fault, and with
the words inline no snapshot could pin them. one data-driven suite now pins all 20 variants.
