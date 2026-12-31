# rule.require.review-a-pull-against-the-architecture-not-only-the-blueprint

> **a first pass grades a pull against the architect rules, line by line, as well as against its task.** a pull that fits a wrong blueprint is still wrong, and the surbehavior's blueprint is the shepherd's own.

per pull, run each layer rule's test on each line it adds. the rules are the architect's; for example:
- a gateway line: did auth yield it, or is it a lossless cast? neither → a defect
- a key: did the caller mint it?
- a call: does it carry one act?

a hit in the blueprint too is a defect in the blueprint: amend it, and say so on the pull.

test: **did this first pass run each layer rule's test on each line, or only check the line against the task?**

blocker: a pull passed as aligned where a line fails a layer rule · a first pass that cites only the blueprint.

⇒ peer: `rule.forbid.pass-a-pull-that-fits-a-wrong-blueprint`
