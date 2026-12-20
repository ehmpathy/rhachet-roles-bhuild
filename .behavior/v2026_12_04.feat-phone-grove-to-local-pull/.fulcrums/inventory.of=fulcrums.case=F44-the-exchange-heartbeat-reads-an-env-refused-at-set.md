# F44 — the exchange's heartbeat reads `PHONE_EXCHANGE_HEARTBEAT_MS`, refused at `set` when not a whole ms

## .the fork

r010 blocker.5 asks for the half-open close at the acceptance grain. at the fixed 30s beat, three
silent beats are 90s, past what one acceptance step should spend.

- **a.** spend the 90s in the suite
- **b.** a test-only seam
- **c.** an env knob any laptop may set, read once where the exchange starts, refused at
  `phone.daemon set` when it is not a whole number of ms above zero

## .taken — c

- a laptop on a link that drops quietly has a real use for a shorter beat, so the knob is no test
  seam
- the beat rides down to the grove reader with each dial, so one value governs both sides
- `set` refuses a bad value before it starts aught, so the knob can never make an exchange that
  dies at boot (E31 by typo)
- the sender's quiet bound (two beats, then the cure) stays on the default: the sender's grove
  cannot read the laptop's env, and a cure shown late is safer than one shown early

## .rework — clean

drop the env read; the spans fall back to the constant.

## .confidence — 80%

lower since the knob adds one env var to the phone's surface, and the readme does not list the
phone's env vars yet.

## .where

- `src/contract/cli/phone/asPhoneExchangeSpansOfEnv.ts` (+ `.test.ts`)
- `src/contract/cli/phoneDaemon.ts`
- `blackbox/role=dispatcher/skill.phone.acceptance.test.ts` [case15][t2]

## .verdict

—
