# F23 — `phone.daemon set` pokes a live exchange's reconcile with SIGHUP

## .the fork

i13 asks for a reconcile on start and on each `rhx phone.daemon set`, with no clock and no path watch. the tethers live in the exchange process; `phone.daemon set` is another process. it can reach the reconcile by:

1. SIGHUP to the pid the exchange's lock names; the exchange reconciles on the signal
2. a request file the exchange watches (a path watch, which i13 rules out)
3. a local socket the exchange listens on (a second listener to keep, for one verb)
4. stop and restart the exchange (each set drops every live tether for a moment)

## .taken

1. the lock already names the pid; a signal needs no new file, port, or watch, and the default SIGHUP of a process with no handler is to end it, so a stale pid that names some other process is guarded by the lock's own liveness check before the signal is sent

## .rework

clean: the poke is one call in `phone.daemon set`; option 3 swaps it for a socket write.

## .confidence

75%: a pid reuse between the liveness check and the signal could hang up an unrelated process. the window is one syscall wide; the lock's pid is checked alive (`isPidAlive`) just before the signal, with no start-time marker to tell a reused pid apart.

## .where

`src/domain.operations/phone/exchange/runPhoneExchange.ts` · `src/domain.operations/phone/exchange/genPhoneExchange.ts`, which `phone.daemon set` calls

## .verdict

open
