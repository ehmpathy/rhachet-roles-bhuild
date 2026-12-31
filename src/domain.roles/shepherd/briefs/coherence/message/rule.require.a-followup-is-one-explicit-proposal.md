# rule.require.a-followup-is-one-explicit-proposal

> **a followup comment declares one proposal, whole: what, the contract before and after, the owner, the wait, the size, and the act on yes and on no. else it posts none.**

the shepherd either has a proposal or has not. a proposal is explicit; the pick that follows is a yes or a no.

## .the shape of the comment

| line | contains |
|---|---|
| proposal | one sentence: the shepherd proposes X |
| before | the contract at this head: payload, who builds each field, the shape, with file paths |
| after | what it becomes: exact shape, what each side derives, what each caller sends |
| task | the task slug, its repo, its pull, its wait, its size |
| on yes | the act: pull into this pull, or a followup pull, and the order |
| on no | what stays as it is |

the comment never says "your pick" over a menu. it asks for a yes or a no on its one proposal, and names the alternative once if one exists.

## .the cues, when then

| when… | then… |
|---|---|
| you would write "followup proposed" | write the proposal, whole, or write none |
| your lean differs from the proposal on the page | the lean is the proposal; cut the other |
| a reader could ask "what exactly would change" | the before and after are absent; add them with paths |
| you cannot declare the after exactly | you have no proposal yet; read the source first |
| a followup changes a contract | the contract, before and after, side by side |
| the comment is posted | read it as the reviewer: yes or no, and what follows each? |

## .the test

> **can the reviewer answer yes or no from this comment alone, and say what changes on each?**

## .enforcement

- a followup that omits its before and after where it changes a contract = **blocker**
- a followup that asks a pick over a menu rather than a yes or a no = **nitpick**

peer: `rule.forbid.ambiguous-followups` · related: `rule.require.verdicts-have-one-sense`
