# F26 — a host with no keyrack is named after the prompt, not before

## .the fork

vision case 1 [t9] says `phone.auth gen` on a host with no keyrack refuses before any prompt, with
`this host has no keyrack yet` and the `rhx keyrack init --owner ehmpath` fix.

a probe of the real keyrack under an empty HOME showed that no public call can tell that host apart
before the prompt:

- `keyrack get` answers `absent`, the same as on a ready host with no key set
- `keyrack status` answers `daemon: not found`, the same as on a ready host with no session
- `keyrack unlock` is the one call that names `host manifest not found`, and on a ready host it may
  prompt the human for a vault
- the sdk checks `context.hostManifest`, a value internal to the keyrack

| option | what it costs |
|---|---|
| a. a bulk unlock before the first prompt | on a ready host, an extra unlock prompt the human never asked for |
| b. read the keyrack's host manifest path | leans on an internal the keyrack never declared; breaks when it moves |
| c. name the init on any failed set, after the prompt | the human sees keyrack's own `host manifest not found. run: rhx keyrack init` on the terminal, then our refusal names the init first, then the rerun |

## .taken — c

it relies only on keyrack's public cli and its exit code. the fix reaches the human at the moment
the set fails, in keyrack's words and ours, and never sends a ready host a prompt it did not need.
the pre-prompt check is owed upstream, caught as a dream:
`.dream/v2026_11_30.reseed.rhachet-keyrack-host-ready-check.md`.

## .rework — clean

once the keyrack sdk offers a host-ready read, `genPhoneAuth` calls it before the first prompt and
throws the vision's refusal. one call, one refusal, one test; no caller changes.

## .confidence — 75%

the 25% is whether the commander reads [t9]'s "before any prompt" as a must. if so, option a is
reachable today at the cost its line names.

## .where

- `src/domain.operations/phone/auth/asPhoneKeyrackSetFailNodes.ts`
- `src/domain.operations/phone/auth/genPhoneAuth.integration.test.ts` — `[case2][t5]`

## .verdict

open — for the commander at the end.
