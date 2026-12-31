# rule.forbid.caller-picks-a-membership-the-gateway-derives

> **no caller picks one of its actor's own memberships (an instructor, a school, a crew, a brand) for a gateway to act as. the gateway derives every membership of the token's user, and asks the service explicitly for each.**

an instructor at two surf schools, last signed in as one, opens a lesson request the other just got. a gateway that reads "as which school" from the app's body shows her naught: the burden sits on the frontend, which cannot know. the gateway acts on behalf of its callers, so the lookup is its own. the service is told explicitly whom to act for, and stays as is.

| 👎 forbidden | 👍 instead |
|---|---|
| a body field `as: { schoolUuid }` on a read or a write | the gateway reads every school the token's user is a member of, and asks the service `for` each |
| an auth check that the token may represent the school the body names, graded as the cure | the auth check is half: the caller should not have to name it at all |
| a "last signed-in school" kept by the app and sent with each call | no school in the body; the gateway answers for all of hers |

not forbidden: a value that is the actor's real intent (which students she asks, which lesson she edits), or a fact of the act (the school whose sign she scanned). those are the app's to send.

## .the test, per field a caller sends

> **can the caller know this value, or does the system already keep it?** the system keeps the set of her memberships → the gateway derives it; the field goes.

ask it beside the auth test, never in place of it: "may she send this?" and "should she have to?".

## .a case, in sandpine

a gateway read took `as: { schoolUuid }`. the crew called it a fork, the shepherd first-passed five heads and ruled it as built, and the sponsor caught it at review.

## .enforcement

- a body field that names one of the actor's own memberships = **blocker**
- a first pass that grades such a field on its auth check alone = **blocker**

peer: `rule.require.review-a-pull-against-the-architecture-not-only-the-blueprint`
