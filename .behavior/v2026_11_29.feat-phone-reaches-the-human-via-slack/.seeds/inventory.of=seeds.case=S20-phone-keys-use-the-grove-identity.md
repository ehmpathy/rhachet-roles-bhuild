# seed S20 · phone-keys-use-the-grove-identity

## .said

> why did it do that? shouldnt it use the ambient aws auth?

## .settled

- a phone key sits under keyrack org `@all`, grove-wide: an `aws.params` key authenticates as the grove's own identity, never an org's declared aws profile
- every read, set, del, and unlock of a phone key names `--org @all`

## .landed

- this route: `PHONE_KEYRACK.org`, the set/del/unlock commands, the reads; a clamp test per read site
