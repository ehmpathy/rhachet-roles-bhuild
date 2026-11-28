# rule.forbid.userpromptsubmit-hooks

> **no role wires a UserPromptSubmit hook. it runs on the human's words, in the human's wait, before the seat can act. each of its milliseconds is theirs.**

## .why

- **it bills the human directly.** every other hook bills the seat. this one runs between the keystroke and the first token the human sees, on every prompt, in every seat they talk to
- **it scales with how much the human talks**, the one rate no seat should make costlier
- **its job has a cheaper home.** what such hooks do (capture the human's words, inject a notice) a later event can do: SessionStart for boot context, Stop or PostToolUse for a notice, the transcript itself for capture

## .the test

> **does this hook run while the human waits for a reply?**

yes → it does not ship. move its act to an event the human does not wait on.

## .enforcement

- a UserPromptSubmit row in any manifest, settings file, or role hooks.yml = **blocker**
- a hook moved off UserPromptSubmit to another event with no budget line = **blocker** (`tactic.quarantine-wasteful-pavement-until-earned`)

---

written by human + beaver 🦫
