# rule.forbid.infra-asks-with-no-peer-read

> **never send the sponsor an infra ask before you read how peer services source the same value.**

| 👎 forbidden | 👍 instead |
|---|---|
| "please copy this key into the prep env", with no peer read | read two peers first; if both keep it as a static, the ask drops |
| an ask for a path no peer uses | ask for the form the peers use |
| an upgrade defect sent up as new | read the peer that ran the same upgrade for its ruled cure |

why: the sponsor's hand is the scarcest in the fleet. a peer's form often needs no hand at all.

## .enforcement

- an infra ask sent with no peer read = **blocker**
- an ask on a path no peer uses, with no reason = **blocker**

peer: `rule.require.read-peer-services-before-an-infra-ask`
