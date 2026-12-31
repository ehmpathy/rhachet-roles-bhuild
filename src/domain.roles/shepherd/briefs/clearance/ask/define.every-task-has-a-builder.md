# define.every-task-has-a-builder

> **a roadmap is only as fast as its slowest owner. a task left to a human waits on the scarcest resource in the fleet, untracked, and no one drives it.**

the rule: `rule.forbid.human-tasks`.

## .task and step are two grains

- a **task** is one benefit at one release: a slug, a repo, a pull, a builder that owns it whole
- a **step** is one act inside a task, in order, marked by who takes it: `😶` a clone, `⚙️` cicd, `👇` a human

no task is a human's. a human takes one step of a task, its shipgate `👇`; any other step a human takes is an assist, below.

## .why no task is a human's

- **a human's time is the bottleneck.** builders run in parallel, at any hour. a human does one act at a time, when free. a task on a human's list waits for that
- **an untracked task is a silent stall.** a builder's route has stones, a pull, checks, and a pulse that reads them. a human's task has none of these, so no check flags it when it slips
- **"needs a human" is usually unproven.** prod reads, applies, closes, and logins look human-only until a builder tries its own levers: a keyrack credential, a role grant, a cicd job, a skill. most turn out to be a builder's
- **a vague ask costs more than the act.** "please renew the session" makes the human research what the builder already knows. to write out the exact steps takes a minute

## .the two kinds of human touch

| kind | what it is | who acts after |
|---|---|---|
| **gate** | a decision only the human may make: an approval, a release stamp, a scope or taste call | the builder runs what the gate unlocks |
| **assist** | a hand only a human has: an sso login, a hardware key, a vendor portal no api reaches | the builder resumes at once, from the steps it wrote |

a gate is expected; the roadmap names it. an assist is the exception; the builder earns it with proof.

## .what a builder owes before an assist

1. **research**: each lever it has (keyrack, its role's grants, cicd, a skill, an api), each one tried
2. **proof**: why none of them reaches the subset, with the error or the doc that shows it
3. **the subset**: the smallest part that needs hands, never the whole task
4. **the steps**: each one a command or a url, in order, with what the human should see at each
5. **the resume**: what the builder does the moment the human is done

## .the shepherd's part

- every task in the roadmap names its builder tree
- the sponsor list has gates alone; work on it moves to its builder
- an assist reaches the sponsor only from a builder, with all five owed above; the shepherd checks them before it goes up
