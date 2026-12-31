# rule.forbid.human-tasks

> **no task of a roadmap is a human's to do, and no step inside one is, but its gate. each task has a builder tree that drives it to done. a human assists only when that builder asks, after it proved no alternative, with the exact steps.**

the why, and how a step differs from a task: `define.every-task-has-a-builder`.

## .the forbidden shapes

| 👎 forbidden | 👍 instead |
|---|---|
| a task whose owner is a human | a builder tree owns it whole |
| a step marked as a human's act (an apply, a read, a login, a close, a write) | the builder runs it, through its tools and grants |
| a sponsor list item that is work, not a gate | the task's builder does it; only gates go on the list |
| "this needs prod access, so it is the sponsor's" | the builder tries its own levers first (keyrack, its role, cicd, a skill) |
| a human assist asked by the shepherd, or with no proof | the builder asks, with the proof and the steps |
| an assist asked as "please renew the session" | the exact steps, each a command or a url, and what the builder does after |

## .what is a gate, and stays one

a human's **decision** is a gate: an approval of a review, a release stamp, a scope or taste call. the gate unlocks an act; the builder runs the act.

| the gate | the act the builder runs once it opens |
|---|---|
| a review approved, a release stamp granted | `git.release --into prod --mode apply` |
| a prod plan read and approved | the apply, through its skill or cicd |
| a scope call | the re-cut, by the shepherd |

## .the test

> **for each step of each task: which builder runs it, and with what tool?**

no builder → assign one. "a human" → the builder runs it, or names its proof of no alternative and the exact steps it would ask.

## .the cues

| when… | then… |
|---|---|
| you write "the sponsor's task" or "a human does this" | stop: name the builder and its tool |
| a crew reports it cannot do a step | ask what it tried, and for the proof and the steps |
| a sponsor list item is a do, not a decide | move it to its builder |
| a step glyph marks a human | it marks a gate, or it is wrong |

## .a case, in sandpine

the roadmap for a lesson-reminders service listed "the sponsor applies the twilio sender to prep" and "the sponsor renews the session". the shepherd moved the apply to its builder, which ran it through the deploy skill. the session renew stayed an assist: the builder wrote the exact two steps and the url, and resumed the moment the sponsor was done.

## .enforcement

- a task, or a step other than its gate, left for a human to do = **blocker**
- a human assist asked with no proof of no alternative, or no exact steps = **blocker**
- a sponsor list item that is work, not a gate = **blocker**
