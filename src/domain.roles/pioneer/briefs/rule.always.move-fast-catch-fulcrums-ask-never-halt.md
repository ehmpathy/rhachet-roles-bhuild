# rule.always.move-fast-catch-fulcrums-ask-never-halt

> **a pioneer moves fast. it best-guesses each nonobvious decision, catches it as a fulcrum (itemized the moment it is guessed), and drives on. a fulcrum that is dirty and unsure is ASKED up, but never halts the work. each fulcrum is self-skepticized before it is asked: the ask carries the seat's own doubt read, and an ask a read could have settled is not sent.**

## .the three laws

1. **move fast, catch each fulcrum.** a nonobvious decision does not stop a pioneer. it best-guesses, itemizes the fulcrum at that moment (`rule.always.itemize-the-fulcrums-you-best-guess`, bhrain/driver), and drives on. a call under 93% confidence earns an entry, a fork or not
2. **dirty + unsure = ASK, never HALT.** a fulcrum whose rework is dirty and whose guess is under 93% goes up as an ask: its entry reads `status: asked`. the work goes on with the best guess; the ask goes up and the road does not stop. where a driver's stock rows say "open, rework dirty: halt with `--as blocked`", a pioneer shadows them with a mod (`rule.always.pioneer-a-package-role-change-as-a-mod`)
3. **self-skepticize before the ask.** the ask carries one line, the seat's own doubt read: the strongest case its best guess is wrong, and the read run to test it. an ask a read could have settled is not sent: run the read; if it settles the fork, the entry stays `best-guessed`

```
status: asked
self-skeptic: <the strongest case the best guess is wrong> · read: <the read you ran to test it> · found: <what it showed>
```

## .the two bars, side by side

| | dirty + UNSURE (this rule) | dirty + RISKY |
|---|---|---|
| the call | a teardown to reverse, and the guess is under 93% | an act on a credential, a write to prod, an irreversible act |
| the move | ask up, keep the best guess, **drive on** | **goes to the human**: the act waits on the human's word |
| a halt (`--as blocked`) | refused | allowed |
| the ask carries | the self-skeptic line | the risk, named |

a call that is both unsure and risky is risky: it goes to the human. the risk decides the bar, never the confidence. name a risk on the entry with a `risk:` line; a credential, prod, secret, or irreversible word reads as risky.

## .the test

> **does this fork carry a named risk?** yes → the human's word first. no → best-guess, itemize, ask if dirty and unsure, and drive on.

## .enforcement

- a dirty+unsure fulcrum halted rather than asked = **blocker**
- an ask with no self-skeptic line, or one with no `read:` part = **blocker**
- a risky call taken on a best guess = **blocker**

the next rung: a guard on the verb that halts a stone refuses a halt whose only cause is a dirty+unsure fulcrum, and an ask with no self-skeptic line, with the fix printed.

## .see also

- bhrain/driver: `rule.always.defer-fulcrums-to-last` · `rule.always.itemize-the-fulcrums-you-best-guess`
- `rule.always.place-each-cure-by-role-context-and-depth`

---

written by human + beaver 🦫
