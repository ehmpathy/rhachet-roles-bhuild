# F08 — the shared ssh socket sits in ~/.ssh

## .the fork

the vision's ssh table puts `ControlPath` under the phone's own dir.

- A: `ControlPath=~/.rhachet/storage/repo=bhuild/role=dispatcher/…/cm-%r@%h:%p`
- B: `ControlPath=~/.ssh/cm-phone-%r@%h:%p`

## .taken: B

- a unix socket path caps at ~104 bytes; the phone's storage path is ~70 bytes before the home dir,
  and `%r@%h:%p` adds a user, a tailnet host, and a port. A can pass the cap, and ssh then refuses
  the socket
- `~/.ssh/` is where ssh itself expects control sockets, and it is user-only by default

## .rework: clean

one constant, `SSH_ARGS_SHARED` in `sdkPhoneGrove.ts`.

## .confidence: 90%

## .where

`src/access/sdks/sdkPhoneGrove.ts`, `SSH_ARGS_SHARED`, used by both `call` and `pull`.
