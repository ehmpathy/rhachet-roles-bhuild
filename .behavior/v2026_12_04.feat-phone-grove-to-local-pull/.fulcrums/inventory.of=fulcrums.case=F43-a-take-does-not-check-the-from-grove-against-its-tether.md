# F43 — a take does not check an entry's `from` grove against the tether it came down

## .the fork

r011 nitpick.1: a grove's spool is written only by that grove, yet no check ties an entry's `from`
to the grove whose tether offered it; a refusal mirror then follows whatever grove `from` names.

- **a.** refuse an entry whose `from.grove` is not the tether's grove
- **b.** take it as offered; the misfile check on `to` stays, and the trust of a forest grove is
  the trust of the ssh key the laptop dials it with

## .taken — b

- `from.grove` is the sender's own `PHONE_GROVE`, its host name by default. the tether's grove is
  the name the laptop's forest gives it. the two need not match: a grove registered as
  `grove-sandpine-v20260901` may run on a host its phone names otherwise. check (a) would refuse
  every text from such a grove, a harm that ships, to guard a spool only that grove writes
- a grove that writes a false `from` already has a shell on itself; the mirror it could misdirect
  goes to a grove the laptop's own forest names, over the laptop's own key
- the `to` check stays, since `to` decides which mailbox on this laptop a take writes

## .rework — clean

once the forest records each grove's phone name, the check is one compare in
`setPhoneSpoolEntryIntoInbox`, with a refusal that names both.

## .confidence — 80%

## .where

- `src/domain.operations/phone/exchange/setPhoneSpoolEntryIntoInbox.ts`
- `src/domain.operations/phone/exchange/asPhoneAddressesOfEntry.ts`

## .verdict

—
