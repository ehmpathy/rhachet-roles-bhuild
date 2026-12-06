# seed S15 · the-first-key-names-the-adapter

## .said

> so, amybe we always have a `phone://channel=grove|slack|etc`, and maybe even phone://grove=xyz, slack=$org, etc. its still an adapter, but the way we specify it becomes more ergo

> and that way its backcompat too

> and that way, the slack key comes from this repos org. and its clear that the slack=xyz = the slack org we target. (e.g., one repo may hold keys that --reach multiple slack orgs). knawmean?

## .settled

- the first key of a `phone://` address names the adapter; its value is the adapter's root: `phone://grove=<grove>/tree=/clone=`, `phone://slack=<workspace>/member=<name>` | `channel=<name>`
- no `adapt=` grain. the grove form is the extant one, so the frame is backcompat with no alias; the `adapt=grove` input cast is dropped
- `channel=grove|slack` is not taken: slack already uses `channel=` for a channel post
- the keyrack `--org` is this repo's org, the owner of the keys; `slack=<workspace>` is the slack workspace a key reaches, so it is the key's `--reach`
- one repo's keyrack may keep tokens that reach several slack workspaces

## .landed

- this route: every address in the vision; the auth flags and keyrack reach; F10, F16, F20
