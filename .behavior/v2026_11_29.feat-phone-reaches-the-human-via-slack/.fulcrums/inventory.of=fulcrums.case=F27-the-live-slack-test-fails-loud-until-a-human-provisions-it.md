# fulcrum F27 · the live slack test fails loud until a human provisions it

## .the fork

the slack web api is the phone's one new external contract. a test that calls it needs a real
workspace, its bot token, and a member id, which only a human provisions (S16).

- (a) a live integration test that fails loud, with the command, while its keys are absent
- (b) a live test that skips while its keys are absent
- (c) no live test; the loopback suites stand in, and a human reads the first dm by hand

## .taken

(a). a skip passes ci with no proof (`rule.forbid.failhide`, tests), and (c) leaves the external
contract unproven (`rule.require.external-contract-integration-tests`). S16 settled that the
integration tests read the keys `phone.auth gen` writes.

- the test: `src/access/sdks/sdkSlack.live.integration.test.ts`
- it reads `PHONE_SLACK_LIVE_CONTACT` (keyrack, env test), a `phone://slack=<workspace>/member=<name>`
  address, so no workspace or person name enters a tracked file
- it reads the token and the member id through `genPhoneAuthKey`, the read the send uses
- it calls the real `auth.test`, then posts one dm to the member

## .rework

clean. a switch to (b) is one guard at the top of the file.

## .confidence

80%. the cost of (a): the integration suite is red on every checkout that lacks the three keys,
ci included, until the human runs them once on the camp vault.

## .where

- `src/access/sdks/sdkSlack.live.integration.test.ts`
- `.agent/keyrack.yml` (env.test names `PHONE_SLACK_LIVE_CONTACT`)
- `5.1.execution.from_vision.yield.md`, phase 6

## .verdict

open, for the commander: the human runs the three commands, or rules (b).
