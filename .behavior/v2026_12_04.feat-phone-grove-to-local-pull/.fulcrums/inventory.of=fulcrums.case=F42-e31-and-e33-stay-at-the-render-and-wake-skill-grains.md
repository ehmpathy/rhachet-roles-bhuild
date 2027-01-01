# F42 — E31 and E33 stay proven at the render and wake-skill grains, not in the phone acceptance suite

## .the fork

r010 blocker.6 asks for E31 (`phone.daemon set` names an exchange that did not surface) and E33
(`git.grove.wake` on a grove with no phone says `no exchange told`) at the cli grain.

- **a.** add a case to `skill.phone.acceptance.test.ts` that makes a real exchange fail to surface
- **b.** keep E31 at `asPhoneDaemonOutput.test.ts` (the render, snapped) and E33 at
  `git.grove.wake.tailnet.integration.test.ts` (the real wake skill, run whole, snapped)

## .taken — b

- E33 is already at the cli grain: the wake test runs `git.grove.wake.sh` itself and snaps each
  `phone:` line, the absent phone, the `did not surface` malfunction it relays, and a `command not
  found`. that file is named integration, but the grain it drives is the skill a human runs
- E31 has no natural trigger left through the public cli. the one a human could hit, a bad
  `PHONE_EXCHANGE_HEARTBEAT_MS`, is now refused at `set` before any start (F44). to make the
  detached exchange die at boot would need a fault seam in prod code with no use but the test
- the words a human reads for E31 are snapped at the render, and the exit code 1 path is one
  `if` in `phoneDaemon.ts` beside the daemon's own UNCONFIRMED path, which shares it

## .rework — clean

a fault seam (an env that makes the exchange program exit at boot) and one acceptance step, in the
test and the program alone.

## .confidence — 80%

lower since a reviewer may weigh the exit-code line as owed at the cli grain on its own.

## .where

- `src/domain.operations/phone/render/asPhoneDaemonOutput.test.ts`
- `src/domain.roles/supervisor/skills/git.grove.wake.tailnet.integration.test.ts`
- `src/contract/cli/phoneDaemon.ts`

## .verdict

—
