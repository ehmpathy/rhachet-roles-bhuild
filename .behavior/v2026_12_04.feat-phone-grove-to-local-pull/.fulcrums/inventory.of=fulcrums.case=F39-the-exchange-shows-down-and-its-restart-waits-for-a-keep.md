# F39 — the exchange shows DOWN in `phone.daemon get`; its restart after a reboot waits for a keep

## .the fork

r010 blocker.2: after a reboot or a crash no process starts the exchange again, and the director
has no sign it is down.

- **a.** start it on every `rhx` call that finds it down
- **b.** show it: `phone.daemon get` reads `exchange: DOWN` with the start command; the restart
  itself waits for a rhachet keep, as a dream

## .taken — b

- the sign is the cheap, safe half, and it lands now, snapped (`asPhoneDaemonOutput.test.ts`
  [case2b], acceptance case3/case4)
- no text is lost while it is down: each waits QUEUED in its grove's spool, and the sender's
  thread names the age and the cure
- a spawn on every call costs each call a lock read and a forest read, and is a contract with
  the laptop's init the phone does not own
- dream: `.dream/v2026_12_20.feat.phone-exchange-restarts-after-reboot.md`

## .rework — clean

a keep runs the extant `phone.daemon exchange` verb; no phone contract moves.

## .confidence — 75%

## .where

- `src/domain.operations/phone/render/asPhoneDaemonGetOutput.ts`
- `src/contract/cli/phoneDaemon.ts`

## .verdict

—
