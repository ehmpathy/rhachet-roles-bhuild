# F33 — the live grove → laptop proof belongs to stone 5.3, not to stone 5.1

## .the fork

the behavior-intent lane grades stone 5.1 against the wish's whole `.done means`, which includes a
live proof (grove → laptop, the director's side run by the director) with both text ids quoted in
the pr. that proof is not yet run.

- **a.** block stone 5.1 until the live proof runs
- **b.** pass stone 5.1 on the build and its clamps; the live proof is stone 5.3's, and it waits there,
  named, on the credential that blocks the push

## .taken — b

- stone 5.3 (`5.3.verification.stone`) owns the live proof: its yield lists
  `the live grove→laptop and laptop→grove proof, with both text ids | stone 5.3 live proof | ⏳`
- the proof needs a build the director can run on its own laptop, so it needs the pr pushed. the push
  needs `EHMPATH_BEAVER_GITHUB_TOKEN` and `EHMPATHY_SEATURTLE_GITHUB_TOKEN`; the keyrack lacks both,
  and only the foreman can fill them
- the director runs its own side of the proof (a bound of the wish), so this seat can not stand in
  for it
- the 5.1 build is proven to its own bar: types, lint, the phone unit, integration, and acceptance
  suites, and acceptance [case15], which drives the whole tether journey over a stub ssh

## .rework — clean

no code moves. if the wisher wants the live proof before 5.1 passes, 5.1 waits on the same
credential 5.3 waits on.

## .confidence — 80%

## .the ask

```sh
rhx keyrack fill --owner ehmpath --env prep --key EHMPATHY_SEATURTLE_GITHUB_TOKEN --refresh
rhx keyrack fill --owner ehmpath --env prep --key EHMPATH_BEAVER_GITHUB_TOKEN --refresh
```

## .where

- `.behavior/v2026_12_04.feat-phone-grove-to-local-pull/5.3.verification.yield.md` (blockers)

## .verdict

—
