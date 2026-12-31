# rule.forbid.stale-records-after-a-recut

> **no open record may still name a task's old shape once a recut retires it.**

| 👎 forbidden | 👍 instead |
|---|---|
| an issue title or body with a retired slug or close condition | retitled to the new slug, its close condition true |
| a pull body that cites old task slugs | each old slug swapped for its new one |
| an eco entry under the old name | renamed to the new slug |
| a recut posted with no sweep of the records | the sweep in the same pulse, one line per record to the coordinator |

peer: `rule.require.sweep-old-slugs-on-a-recut`
