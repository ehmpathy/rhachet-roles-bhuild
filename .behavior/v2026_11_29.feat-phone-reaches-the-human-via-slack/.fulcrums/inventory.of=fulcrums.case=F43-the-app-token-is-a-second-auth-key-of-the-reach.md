# fulcrum F43 · the app token is a second auth key of the reach

## .the fork

socket mode needs an app-level token (`xapp-…`, scope `connections:write`), apart from the bot
token. slack mints it by hand, under basic information; no manifest field makes one.

- (a) `PHONE_SLACK_APP_TOKEN` is a second key of `phone.auth` at `phone://slack=<ws>`, on the same
  vault as the bot token; `gen` asks for both, and proves each (`auth.test`, `apps.connections.open`)
- (b) a separate `phone.auth gen --key app` step, so a send-only org never mints one

## .taken

(a). replies are baseline (S18), so every org mints it; one `gen` walks the human through both. an
org set up before this change reads `app token: absent` on `phone.auth get`, and the receiver rests
with the `gen` line that fixes it; its sends are unharmed.

## .rework

clean. split the key list per verb.

## .confidence

85%.

## .where

- `src/domain.operations/phone/adapters/slack/PHONE_SLACK_KEYS.ts`
- `src/domain.operations/phone/adapters/slack/genPhoneAdapterSlack.ts`

## .verdict

open, for the commander.
