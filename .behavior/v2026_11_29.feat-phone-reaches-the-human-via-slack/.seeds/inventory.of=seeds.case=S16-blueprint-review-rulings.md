# seed S16 · blueprint-review-rulings

## .said

on the first live send, which needs a workspace, a member, and a human at the tty:

> yeah, i'll run phone.auth gen

on a test credential for the slack integration tests:

> yep, via phone.auth gen

on whether the grove daemon hosts receivers now or with the reply leg:

> build immediately

## .settled

- the human runs `phone.auth gen` for the first live send; the workspace and member are his to pick at that prompt
- the integration tests read the keys that `phone.auth gen` writes; no separate test token is provisioned
- the grove daemon hosts adapter receivers in this ship; overturns F21

## .landed

- this route: the blueprint's `.the grove daemon`, `.test coverage`; F21
