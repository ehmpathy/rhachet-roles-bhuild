# rule.forbid.edit-what-another-seat-authored-or-approved

> **text a party approved stays as approved. a change you did not author stays out of your handoff. fix the point downstream, in what you own; a change to an approved artifact needs a new approval.**

an approval binds the bytes it was given on. an edit after it makes the approval a claim about text that no longer exists. a handoff that carries a change you did not make hides its author, and the reader grades your work on work that is not yours.

| when… | then… |
|---|---|
| a flaw shows in an approved artifact | fix it downstream, in what you own; or ask for a new approval with the diff and the why |
| you edit an approved artifact in place | stop: the approval is void; no edit stands without its own approval |
| the tree held a change before your route began | leave it out of the pr or handoff; name it in the body as not authored by you |
| a review critique lands on carried text | send it as a follow-up task to the owner; never as an edit inside the carry |

## .the test

> **can the reader tell, for each line in my handoff, who wrote it and who approved it?**

no → cut the line, or name its author.

## .enforcement

- an approved artifact edited with no new approval = **blocker**
- a change in a handoff that its sender did not author, and does not name as such = **blocker**

peer: `rule.forbid.cure-a-peers-miss-in-your-own-seat.md` · `rule.always.collaborate-never-replace-or-dictate.md`

---

written by human + beaver 🦫
