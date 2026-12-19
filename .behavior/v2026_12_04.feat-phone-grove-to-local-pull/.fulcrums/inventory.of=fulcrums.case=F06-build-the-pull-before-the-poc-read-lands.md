# F06 — build the pull while the director's poc read is still awaited

## .the fork

- **A (taken)**: build the grove-side spool and the laptop-side pull now; the director's read lands before the pr, and the live proof (5.3) still runs end to end
- **B**: halt until the director reports the read

## .taken, why

every way the poc read can fail is a config fix, not a design change:

| poc outcome | fix | code change? |
|---|---|---|
| the alias fails, the tailnet ip reads | point the alias `HostName` at the tailnet name | none |
| `Permission denied (publickey)` | add pop-os's key to camper's `authorized_keys` here | none |
| a timeout on both | the tailnet path itself | none |

no outcome brings back a transport the research rejected: each needs either an inbound port on the laptop (B, C) or a third party (D, E, F). so the pull's code stands whatever the read says.

## .rework

clean: if the poc reveals a fact this table misses, the spool and pull code are new files plus one branch in the send; a revert is a file delete.

## .confidence — 85%, low because

the wish asked for the poc before the full build. the build here is ahead of the read, not ahead of the poc: the entry is written and the command handed over. the pr opens only after the read lands.

## .where

`5.1.execution.from_vision.yield.md` · the pull build section
