# rule.require.read-peer-services-before-an-infra-ask

> **before an infra ask goes to the sponsor (an ssm copy, a secret, a grant, a manual aws act), read how two peer services source the same value.** a peer pattern often drops the ask or moves it.

| the peers | then |
|---|---|
| keep a static where the crew asks a secret | the ask drops; the crew follows the peer |
| keep it at another path or form | the ask moves to that form first |
| ran the same upgrade | read their route yield for the same defect and its ruled cure |

## .the test

> **how do two peers source this value, and would their form make the ask vanish or change?**

## .a case, in sandpine

the lesson-reminders service asked for an ssm copy of a twilio key in its prep env. two peer services, `svc-lessons` and `svc-rentals`, kept the key as a static in their deploy config, so the ask dropped and the crew followed the peer.

## .enforcement

blocker: an infra ask sent with no peer read · an ask on a path no peer uses, with no reason.

peer: `rule.forbid.infra-asks-with-no-peer-read`
