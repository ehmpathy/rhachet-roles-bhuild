# rule.forbid.unranked-slips

> **never chase slips in the order they print, or by how long each has been quiet.**

| 👎 forbidden | 👍 instead |
|---|---|
| the quietest task chased first | the one with the least buffer left first |
| a slip with six days of buffer raised like one with none | say the buffer left on each |
| laid buffer read as buffer left | take off the days it already runs late |
| a slip kept quiet since it still has buffer | raise it now; buffer ranks it, never excuses it |

why: two tasks two days quiet are not equal. one moves the live day, the other does not.

## .enforcement

- a slip with buffer chased ahead of one with none = **blocker**
- a slip left unraised because it still has buffer = **blocker**

peer: `rule.require.rank-a-slip-by-the-buffer-left`
