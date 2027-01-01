# F41 — `asPhoneTextSpoolGrove` keeps its tolerant parse, not the record parser that throws

## .the fork

r011 nitpick.8: the grove is read off `record.to` by a regex; the change already has
`asPhoneAddressFromRecord`.

- **a.** call `asPhoneAddressFromRecord`
- **b.** keep the regex, which returns null on a malformed `to`

## .taken — b

- `asPhoneAddressFromRecord` throws a MalfunctionError on a malformed record. `asPhoneTextSpoolGrove`
  runs inside `phone.text get` for every text in the thread; one hand-edited record would then
  fail the whole thread render, where today it reads as "not spooled" and the rest still show
- the swap also needs `groveSelf` threaded into its three callers, a ripple beyond this round

## .rework — clean

one function body; its input gains one field.

## .confidence — 80%

## .where

- `src/domain.operations/phone/text/asPhoneTextSpoolGrove.ts`

## .verdict

—
