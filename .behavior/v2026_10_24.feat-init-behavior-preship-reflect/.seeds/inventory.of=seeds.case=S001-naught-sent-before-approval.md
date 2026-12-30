# seed S001: naught is sent before the approval

source: #601 issuecomment-8220769237, 2026-12-30

## .said

> each route teaches the next. a 7.reflect stone asks what we could have done better, three whys
> deep, and lands each lesson and its cure in the repo that owns it

its clear these are only dispatched after pull approval right?

and the expectation is that sponsor will review these, then potentially iterate, then approve pull - and driver of route will know that they need to still commit all to the pull and push up before they release it.

given that approvals do not get dropped. and if they do, sponsor will reapprove

i.e., before release, the tree must be fellable.

i.e., maybe we need a 7.1 reflect and a 7.3 release, where the release is blocked on pull approval AND the dispatch of the cascades AND the fellability of the tree?

## .settled

- the cascades are sent only after the pull is approved; the approval is the leave to send them
- 7.reflect splits: 7.1.reflect, then 7.3.release
- 7.3.release waits on three: the pull approved, the cascades sent, the tree fellable

## .landed

| where | what |
|---|---|
| templates | 7.1.reflect, 7.3.release |
