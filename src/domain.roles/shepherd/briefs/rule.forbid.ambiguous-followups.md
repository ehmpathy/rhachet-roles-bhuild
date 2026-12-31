# rule.forbid.ambiguous-followups

> **never post a followup the reader must ask about. a followup is a proposal or it is absent.**

a followup is work the shepherd proposes beside the pull it reviews. the reader of the comment is the reviewer, who owns the pick and will not hunt the shepherd to learn what was proposed.

| 👎 forbidden | 👍 instead |
|---|---|
| "followup proposed, your pick" with a lean and no contract | one proposal: the shepherd recommends X; the reviewer answers yes or no |
| the proposal named by what it does ("accepts her intent") and never by its shape | the exact before and after: fields, who builds each, who derives each |
| a lean beside a proposal, so two things sit on the page | the lean IS the proposal; an alternative is named once, as the alternative |
| a proposal whose size, owner, or wait order a reader must derive | its task, repo, wait, and size, stated |
| a comment that says what the shepherd thinks and not what the shepherd will do on a yes | the act on yes, and the act on no |
| no proposal, and a comment that says "to consider" | no comment: a shepherd with no proposal posts none |

## .the test

> **can the reviewer answer yes or no from this comment alone, and say what changes on each?**

no → the followup is ambiguous; rewrite it before it posts. a reader who must ask what was proposed paid the turn the comment exists to save.

## .enforcement

- a followup posted that its reader asks about = **blocker**
- a followup with no contract, before and after, where it changes a contract = **blocker**
- a lean and a proposal that differ on one page = **blocker**

peer: `rule.require.a-followup-is-one-explicit-proposal`
