# F2 · a text the daemon says this instant is the daemon's: no wait, no block of its own

- **fork**: (a) skip a live claim in silence, as today · (b) wait on it, bounded, then tell or
  name it · (c) never wait; name it only inside a block that exists for another text
- **taken**: (c). a Stop hook that stalls or blocks keeps the seat mid-turn, the one moment a
  daemon `clone say` must find it at its prompt — so (b) can cause the withhold it guards
  against. a say that fails settles QUEUED or FAULTED with its own reason, and a re-QUEUED text is
  told at the next stop. (a) is kept for the lone case, but no longer in silence when a block runs
- **the invariant, honest**: each QUEUED text is told, named unsaid, or owned by a live daemon say
- **rework**: clean — one branch in `setPhoneTextsToldAtStop`
- **confidence**: 80% — whether a seat mid-Stop-hook reads as "not at its prompt" to `clone say`
  is inferred from #753's focus read, not measured
- **where**: `src/domain.operations/phone/text/setPhoneTextsToldAtStop.ts`
- **slug note**: the file name keeps its first title, so its citations stay valid
