# g001 — a grove clone can text a laptop seat

## .surface

`rhx phone.text set` and `rhx phone.text get`, run by a clone on a grove

## .promise

a clone on a grove can text a seat on a laptop whose forest names that grove. while the laptop's phone runs and reaches the grove, the text is said into the seat once, and `phone.text get` on the grove shows it DELIVERED. if it cannot land, `get` shows it QUEUED with the reason, or REFUSED with the cause and the fix. the laptop needs no inbound port for any of it.

## .since

unreleased (pr #783)

## .relies on

- `i001-a-text-lands-once-per-seat`
- `i002-a-text-leaves-the-grove-only-once-the-laptop-has-it`
- `i005-a-dropped-tether-strands-no-text`
- `i008-every-text-ends-in-a-status-its-sender-can-read`
- `i012-each-live-grove-in-the-forest-has-one-tether`
- `a001-the-laptop-reaches-each-grove-by-outbound-ssh`
- `a005-each-receiver-tree-has-a-live-actor-with-the-dispatcher-role`

## .exclusions

observable today, promised never — do not build on these:

- how fast a text lands (seconds today; no bound is promised)
- the words of the stdout and of the seat's say; only the statuses are promised
- where or how the grove keeps a text before it lands
- the names of the processes on the laptop or the grove
