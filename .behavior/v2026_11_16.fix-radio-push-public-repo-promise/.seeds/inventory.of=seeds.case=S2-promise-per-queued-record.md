# seed: a promise per queued record

## .said

> why not require folks to amend each enqueued radio task with its own --promise? seems like the grant of
> --promise on drain is a hazard; encourages lazy behavior.

## .settled

a promise is set on one held record at a time, via `queue set --uuid <uuid> --promise`. `drain --promise`
is refused, and the refusal names that command.

## .landed

`asRadioVouchCommand.ts`, `radioTaskQueue.ts`; journey [case6] [t3]–[t4.1], [case17]
