# rule.require.post-each-change-on-the-pull-for-the-reviewer-to-pick

> **each change the shepherd wants on a reviewed pull is posted on the pull, through the coordinator. the reviewer picks: into this pull, or a followup. no task is minted before the pick.**

## .the duty

1. before the pull's first review, a change the shepherd wants may land on it
2. after the first review, the shepherd pushes no code onto a crew's pull. the change goes to the builder crew through the coordinator, who posts it as a comment on the pull
3. the post names what, why, and the shepherd's lean; the reviewer picks: into this pull, or a followup
4. only after the pick is a followup task minted, with a fresh slug, in dependency order. an unreviewed pull takes the shepherd's change in its own tree
5. the post: `rhx git.pull.comment.set --which <n> --in <org/repo> --key followup-<slug> --from <file> --mode apply`

## .the test

> **could the reviewer, from the pull alone, name every change since their review?**

## .the cues

| when | then |
|---|---|
| the shepherd wants a change after a review | post it on the pull, the reviewer picks, then mint |
| a blueprint change reaches a different, reviewed task | post it on that pull; a followup task only after the pick |
| a coordinator text says changes go to a followup | it means the shepherd's own changes, never what a review asked |

## .enforcement

blocker: a followup minted before the reviewer picked · a followup the reviewer never saw on its pull · a shepherd change pushed onto a reviewed pull.
nitpick: a post that names no lean.

## .why

`catalog.of=rug.review-defect._.md`, the rugpull entry. the post is how the reviewer keeps full view.

## .see also

- `rule.forbid.rugpulls`: the forbid peer
- `catalog.of=rug.review-defect._.md`: the root
