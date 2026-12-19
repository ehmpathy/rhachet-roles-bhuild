# S3 — the default tries as-ehmpath first, on every box; then as-human

## .said

> we want the humans box to fallback to robot keyrack imo; i.e., try as-ehmpath first, because only ehmpaths use these tools typically. knawmean?

## .settled

- the no-`--auth` default = `coalesce(as-ehmpath, as-human)`, on every box, a human's too
- `as-ehmpath` = `coalesce(as-ehmpath-via-keyrack, as-ehmpath-via-ambient)`
- supersedes S1: the git email no longer picks the identity before any read; it only bars the ambient spot and `as-human`

## .landed

- `getGithubTokenByEhmpathFirst`, `RADIO_AUTH_DEFAULT`, the `--help` rows, the vision table; F17 overturned
