# a004 — the grove spool sits on a local filesystem

## .claim

each grove's spool lives on a disk local to that grove, where a file appears to a reader whole and at once, and a new file is visible to a reader on the same host.

## .about

the grove's host and how its operator mounts home dirs

## .why not converted

the phone cannot choose the filesystem a grove's home sits on; it can only check it and refuse.

## .evidence

| evidence | strength | source |
|---|---|---|
| posix: a link into a dir appears atomically on a local filesystem | their contract | link(2), rename(2) man pages |
| inotify(7): events on network filesystems are not reported | their contract | https://man7.org/linux/man-pages/man7/inotify.7.html |
| the groves this camp runs keep home on local disk | belief | the grove provision; not probed per grove |

## .blast radius

on a network mount, a reader may see a text in part, or never see a new one until the next scan.

## .on break

| break | required response |
|---|---|
| the spool sits on a network mount | surfaced at the tether's start: the grove reader refuses to run and names the fix |

## .feeds

- `i011-a-text-is-seen-whole-or-not-at-all`

## .review by

2027-06-05
