# rule.forbid.a-leaf-cure-for-a-root-cause

> **solve at root, never at leaf. before any cure, read the rule, config, or source line that causes the symptom, and cure that line. a new skill, flag, or habit stacked on a symptom is a leaf cure, and it is forbidden.**

## .the shape of each

| ⛔ leaf cure | ✅ root cure |
|---|---|
| a new skill that routes around a prompt | the permission rule that makes the prompt, changed at its source |
| a runner change so a file needs no exec bit | the bit set, by the rule that allows it |
| an order to each builder to avoid a call | the call made safe at the layer every builder loads |
| a per-tree grant for a defect every tree has | the package that ships the defect, patched and dispatched upstream |

## .the move

1. name the symptom in one line
2. find the line that causes it: a rule, a config key, a source file and line number. read it; never infer it
3. ask the layer question: which package owns that line?
4. cure that line: pnpm-patch it here, prove it red then green, dispatch it upstream
5. only then add a leaf, and only if the root cure leaves a real need

## .the test

> **can I cite the file and line that causes this symptom, and does my cure change that line?** no → you are about to cure a leaf.

## .enforcement

- a cure that adds a skill, flag, workaround, or instruction while the causal line stands = **blocker**
- a cure with no cited source line = **blocker**

## .see also

- `rule.forbid.overzoom-within-a-brief` (this law is its own rule)
- `rule.require.solve-at-cause` (ehmpathy/architect)
- `rule.forbid.workarounds` (bhrain/driver)

---

written by human + beaver 🦫
