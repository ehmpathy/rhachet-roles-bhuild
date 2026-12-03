# rule.always.pave-a-skill-when-a-chartered-command-is-refused

> **when your charter authorizes an act and a hook or classifier refuses its hand-typed command, pave a skill that does the act. a skill is how a guard sees the act is safe.**

## .why

a guard judges the shape of a command, never the charter behind it. a hand-typed `cd <tree> && bash <executable>` reads the same whether it serves an order or escapes one, so the guard refuses both. a skill carries what the raw shape cannot show:

- its target is derived by name, never typed as a path
- it refuses each escape shape before it acts (main, a path out of the tree, a symlink, empty input)
- it plans by default and reads its effect back after apply
- it has a header, a `--help`, a test, and a catalog row a reviewer can read

so the guard judges a bounded, reviewed verb, not an open shell.

## .the moves

| when… | then… |
|---|---|
| a chartered act is refused as unpaved, cross-tree, or by a classifier | pave a skill that does that one act; run the act through it |
| you would reword, wrap, or split the refused command | 🔴 stop. a new shape of the same raw command is a workaround |
| the refused act is a human gate (a meter, approval, credential, release) | no skill lifts it; surface the exact command to its holder |
| the skill is refused too | report the refusal in full to the human; never route past it |

## .the test

> **does the skill make the act safer to judge, or only harder to see?** safer → pave it. harder → that is a workaround; stop.

## .enforcement

- a chartered act left undone after a refusal, with no skill paved = **blocker**
- a refused command retried in a new shape = **blocker**
- a skill that hides an act a guard would refuse on its merits = **blocker**

peer: `rule.always.find-the-paved-tactic-first-else-pave-it`

---

written by human + beaver 🦫
