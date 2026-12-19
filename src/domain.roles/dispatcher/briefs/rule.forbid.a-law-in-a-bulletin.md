# rule.forbid.a-law-in-a-bulletin

> **bulletins = temporary information. roles = permanent information for the role.**

| ⛔ forbidden | ✅ instead |
|---|---|
| an order, a rule, a "never" or "always", posted as a bulletin | a `rule.*` brief in the role whose reader acts on it, at say in its boot.yml; then a pointer bulletin (`new brief unlocked: <path>`, `--ttl 3h`) |
| `expires-if: the human changes this rule` | that is no expiry; that is a law. pave it in the role |
| a bulletin "for now", with the brief "later" | the brief now; a bulletin only for a fact that ends on a world event |
| a lesson taught twice, kept only on the board | the second time, the role brief plus a tool check |

a bulletin carries only a TEMPORARY fact: an outage, a stopgap until a release, a freeze until a date. its `expires-if` names a world event that will happen (*"the forecast api is back up"*).

## .why

- a bulletin is shown once per seat, then its seen mark hides it. a law shown once is gone after the next compact
- a brief boots into every session, so a law there reaches the seat that starts tomorrow
- an expiry that waits on a rule change never comes, so the post never retires and the board fills with laws

## .the test

before `bulletin set`: **will this still be true if the event in expires-if never comes?** yes → it is a law; write the role brief.

## .enforcement

- a durable law in a bulletin = **blocker**
- `bulletin set` refuses a body that declares a law (never / always / a director must), and an expires-if that names an order or rule change rather than a world event

peer: `rule.forbid.broadcast-what-a-brief-owns.md`
