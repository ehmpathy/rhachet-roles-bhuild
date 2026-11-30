# inventory.of=assumption — subdomain=phone

the conditions the world keeps, on which the phone's correctness rests.

| id | statement | strength | response on break |
|---|---|---|---|
| a001 | `a001-a-receiver-host-reads-its-own-input-box` — a text reaches a seat only when its host reads its box as idle and clear | strong on a host that runs rhachet 1.54.8 or later; weak on an older host | surfaced: the text waits QUEUED under `peer screen unread`, visible; the reason and `phone.text --help` name the check and the fix |

census: 1 assumption.
