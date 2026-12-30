# seed S002: a refused commit is cured, never passed over

source: #601 issuecomment-8220820336, 2026-12-30

## .said

> refused commit is held

why wouldnt the refusal be resolved? if its a cron issue, then it resolves after a sleep. if its a code issue, then it needs fixed. right?

## .settled

- a refused commit is resolved, not held: a time refusal clears after a wait, a code refusal is fixed

## .landed

| where | what |
|---|---|
| templates | 6.preship |
