# fulcrum F46 · the phone subdomains keep their two-way imports this round

## .the fork

peer round i002 found `auth/` and `adapters/` (and `address/` and `adapters/`) import from each
other, and `text/` calls `delPhoneContactKeys` and `asPhoneContactsSetCommand`.

- (a) leave the imports; each one calls a declared operation, never a dao or a private field
- (b) move the reach and command transformers to a neutral `phone/reach/`, and hand an adapter the
  credentials its caller read, so the imports run one way

## .taken

(a) this round, with (b) caught as a dream. each import calls an exported operation of the other
subdomain (`rule.forbid.multiplicative-composition` forbids a read of internals, and none is made).
the clear of a wrong id in `text/` calls auth's own `delPhoneContactKeys`, so auth still owns where
a key sits; `text/` only decides that the send proved the id wrong. (b) is the cleaner graph and
changes no behavior.

## .rework

dirty. (b) moves some thirty files across four subdomains, each with its tests and snapshots.

## .confidence

70%. a commander who wants each subdomain to read alone before this ships would pick (b) now.

## .where

- `src/domain.operations/phone/auth/`, `adapters/`, `address/`, `text/`
- `.dream/v2026_12_01.refactor.phone-auth-subdomain-cycle.md`

## .verdict

open, for the commander.
