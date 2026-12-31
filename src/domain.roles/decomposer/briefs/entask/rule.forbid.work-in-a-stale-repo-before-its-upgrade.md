# rule.forbid.work-in-a-stale-repo-before-its-upgrade

> **no task may build in a repo more than 3 months past its last declapract upgrade until that
> upgrade lands.**

| 👎 forbidden | 👍 instead |
|---|---|
| a task cut in a stale repo with no upgrade task before it | an upgrade task first in that repo, in the roadmap, with a build wait from each task there |
| an upgrade left out of the roadmap, open only as a pull | the pull named as the task, at the lowest number in its milestone |
| a wait that puts the upgrade behind another task in its repo | the upgrade first; the other rebases on it |
| the upgrade kept back until the roadmap is approved | seeded the moment it is detected |
| a tool patched, or a gap filed upstream, for a defect the upgrade cures | the upgrade |

peer: `rule.require.declapract-upgrade-before-work-in-a-stale-repo`
