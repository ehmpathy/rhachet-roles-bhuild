# rule.forbid.overzoom-within-a-brief

> **a brief holds one subject at one zoom. a sub-claim that stands alone (an antipattern, a mechanism detail, a fix recipe, an incident) gets its own brief or rule, cross-referenced by name from the parent; it is never accreted inline.**

## .why

an inline overzoom buries a law inside a howto or an identity, where no reader looks for it: it cannot be cited, priced, enforced, or retired alone, and the parent grows past its one subject. a dedicated rule boots on its own cue, holds its own test and enforcement, and the parent stays short.

this applies the lessons the librarian and the learner already hold:
- `rule.prefer.decompose-a-subject-via-suffixes` (bhrain/librarian): eject a distinct sub-claim into a peer; the root carries a pointer, never the body
- `rule.prefer.rules-that-refout` (bhrain/librarian): a rule carries its cue and refs out its argument
- `rule.require.rules-are-clusters` (bhrain/librarian): a rule, its argument, and its examples are files of one cluster
- `rule.require.specialize-a-rule-its-readers-look-past` (bhrain/learner): a reader who misses a law in a parent needs a named rule of its own

## .the test, before a write to a brief

> **would this paragraph hold its own enforcement line?** yes → it is a rule: write `rule.<directive>.<topic>.md` (and its `.md.min`), boot it, and cite it by name from the parent.

| the inline shape | its home |
|---|---|
| a "never do X" or "X fails because" inside a howto | `rule.forbid.<x>` |
| a mechanism detail with its own test | `rule.require.<x>`, or a `define.<x>` the rule refs out to |
| an incident told in full | a case file beside the rule |
| a law inside an identity (`im_a.*`) | `rule.forbid.rules-in-an-identity-brief` |

## .enforcement

- a standalone law or antipattern written inline in a howto, define, or identity brief = **blocker**
- a dedicated rule that the parent does not name = **nitpick**

---

written by human + beaver 🦫
