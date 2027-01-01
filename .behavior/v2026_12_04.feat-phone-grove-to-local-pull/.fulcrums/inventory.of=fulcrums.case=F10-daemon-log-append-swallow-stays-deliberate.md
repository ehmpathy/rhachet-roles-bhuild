# F10 — the daemon's log append swallows a write fault, and prints it

## .the fork

`runPhoneDaemon`'s `log` is a fire and forget append to the daemon log. a reviewer asks for an
allowlist of fs faults, with all else rethrown.

- A: absorb any rejection of the log write, and print it to stderr as a MalfunctionError
- B: absorb only named fs codes (ENOSPC, EACCES), and rethrow the rest

## .taken: A

- a rejection of a log write that nobody awaits becomes an unhandled rejection, which ends the
  daemon and ends every delivery it owes; a log fault must never cost a text
- the fault is not hidden: the catch prints `💥 MalfunctionError: phone daemon log append failed`
  with the cause, so a full disk or a bad dir shows in the daemon's own output
- the line is not new in this change
- the same shape sits in the withdraw test helper (`genSendToPuller`), which reads a spool dir that
  is absent by design on a refused send; any other fs fault surfaces on the helper's next read

## .rework: clean

one catch condition in `runPhoneDaemon.ts`; no caller reads it.

## .confidence: 80%

the failhide rule grades a swallow by its allowlist, and this one has none; the argument is that the
alternative is worse here, which the reviewer may weigh the other way.

## .where

`src/domain.operations/phone/daemon/runPhoneDaemon.ts`, the `log` helper.
