# F34 — the withdraw's check-then-delete gap waits for a rename claim, in its own change

## .the fork

`delPhoneTextAtPeer` checks the read marker, then deletes the spool entry: two fs calls, while the
grove reader runs in another process. a read that lands between the two leaves the sender's `out`
copy WITHDRAWN for a text the laptop has, until the settle mirror flips it to DELIVERED.

- **a.** close it here: claim the entry by an atomic rename, then read the marker
- **b.** leave it, named, with the fix caught as a dream

## .taken — b

- the fix is not CLEAN: it changes the spool dao contract and how the grove reader lists a tree's
  dir, and that reader ships down every live tether
- the gap is the span of two fs calls; its harm is a transient false status that the mirror
  corrects; no text is lost or said twice
- the fix is caught whole: `.dream/v2026_12_20.fix.phone-withdraw-claims-the-spool-entry.md`

## .rework — clean

the dream's shape lands in its own change; no caller of `delPhoneText` moves.

## .confidence — 75%

## .where

- `src/domain.operations/phone/text/delPhoneText.ts` (`delPhoneTextAtPeer`)

## .verdict

—
