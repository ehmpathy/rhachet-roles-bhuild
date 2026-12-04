# F03 — the laptop's tree daemon pulls every 15s, and stays awake while its forest names a grove

## .the fork

- **A (taken)**: the extant per-tree daemon pulls on a 15s cadence. while `<forestDir>/groves/` names at least one grove, the idle exit does not fire; with no grove, the daemon idles out as today
- **B**: pull only from the onStop hook and on `phone.daemon set`; the daemon idles out as today
- **C**: a new per-laptop pull daemon

## .taken, why

- the receiver may sit idle for hours; a pull that only fires on a stop hook leaves a text unsaid to a seat that never stops. B fails the core case
- C is a second daemon to start, lock, and log; the per-tree daemon already does all three and already says texts into seats
- 15s: one ssh call per grove per quiet tick (ack + read in one), plus one per text settled, over a persisted master shared by every tree on the laptop. a text between clones lands within a tick; a shorter cadence buys no felt gain

## .rework

clean: the cadence is a cli constant beside `tick` and `idleExit`; the wake rule is one predicate.

## .confidence — 70%, low because

a laptop daemon that never idles out is a behavior change for any laptop with a forest. it is cheap (one call per grove per quiet 15s tick) but it is new.

## .where

`src/domain.operations/phone/daemon/runPhoneDaemon.ts` · `src/contract/cli/phone/getPhoneDaemonProgram.ts`
