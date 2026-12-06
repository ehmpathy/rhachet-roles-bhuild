# a001 — no clone sets `__I_AM_HUMAN=true`

## .statement

a clone never runs a phone command with `__I_AM_HUMAN=true` in its env. a run that carries it is a human at the keys.

## .why it is an assumption

the world keeps it, not this repo. a process can not prove who set its env. this is the same check `radio.uses`, `git.commit.uses`, and `phone.contacts.uses` make.

## .what rests on it

only the meter reads: `isPhoneCallerHuman` admits a caller to act on a seat it is not (`phone.contacts set --for`) and to flip `phone.contacts.uses`.

`[i001]` does NOT rest on it. a slack grant (`phone.contacts set` for a slack address), `phone.auth gen`, `phone.auth set`, and `phone.auth del` each refuse unless stdin is a real tty (`context.isTty` reads `process.stdin.isTTY` alone). no env var stands in for the tty, so a clone that sets the flag is still refused there.

## .evidence

- a clone's commands run through its brain's shell tool, with no stdin tty
- a clone's boot does name `__I_AM_HUMAN`: several booted skill headers (`phone.contacts.uses`, `radio.uses`) say a human may set it. so a clone knows the var; it is told the var is for a human, and none of its own work needs it
- each human-only meter across these roles rests on the same signal, with no break on record
- `skill.phone.slack.acceptance` `[case25][a001]`: a run with the flag and no tty is refused at `phone.auth gen`, `phone.auth del`, and a slack grant; red when the env stands in for the tty

## .strength

weak to medium. a clone knows the var from its boot and could set it. no guard stops a clone that means to lie at a meter; the guard stops a clone that acts by mistake, which is the case that occurs. the human-contact grant and the keys sit behind the tty, which a clone can not forge.

## .blast radius, if broken

a seat acts on a peer seat's contacts, or flips the contacts meter of its tree. it can not add a human contact or touch a key: those need the tty. the token never moves: it stays in the keyrack.

## .required response on each break

surfaced. a seat seen with `__I_AM_HUMAN` in its env is a defect: the human reverts what it changed (`rhx phone.contacts del --address <address> --for <seat>`, `rhx phone.contacts.uses block`), and the meter moves to a check a clone can not forge (a real tty alone, or a signed grant).

## .review by

2027-06-01.
