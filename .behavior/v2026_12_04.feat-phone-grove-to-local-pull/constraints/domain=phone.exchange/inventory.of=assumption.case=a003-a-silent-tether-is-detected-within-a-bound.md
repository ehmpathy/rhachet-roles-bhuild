# a003 — a silent tether is detected within a bound

## .claim

an ssh tether whose far end has vanished (a sleep, a dropped network) is reported dead to each end within a bound the phone chooses, through probes that go unanswered.

## .about

openssh, on the laptop and on each grove

## .why not converted

a half-open tether looks alive to both ends until a probe or a write proves it is not; no local check can tell sooner.

## .evidence

| evidence | strength | source |
|---|---|---|
| a client that sends alive probes drops a session after a count of unanswered probes | their contract | ssh_config(5), `ServerAliveInterval`, `ServerAliveCountMax` |
| a write to a closed pipe fails | their contract | write(2), pipe(7) |

## .blast radius

a dead tether that looks alive strands every text spooled after it died, and keeps a grove process alive with no laptop behind it.

## .on break

| break | required response |
|---|---|
| a dead tether goes unseen past the bound | surfaced: the catch-up scan on the next redial offers every waited text (`i005-a-dropped-tether-strands-no-text`); a grove process past its tether exits on its next heartbeat (`i010-no-grove-process-outlives-its-tether`) |

## .feeds

- `i001-a-text-lands-once-per-seat`
- `i005-a-dropped-tether-strands-no-text`
- `i010-no-grove-process-outlives-its-tether`

## .review by

2027-06-05
