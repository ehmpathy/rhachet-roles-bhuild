# F10: a wake fault prints a MalfunctionError line, and the post still exits 0

## .the fork

the post lands, then a wake fails (a roster unreadable, an inbox write, a daemon that does not start). what does the human see, and what is the exit?

- A. exit 1, so the header matches its exit code; the post has landed, yet the verb reads as failed
- B. exit 0 for the post, and one `💥 MalfunctionError:` line per fault on stderr
- C. exit 0, and a fault line with no class qualifier

## .taken: B

- **the exit names the verb's outcome.** `set` promises a post; the post landed. an exit 1 would make a caller retry a post that is already on the board, which rewrites its said-at and shows it to every seat again
- **the header names the fault's class.** the wake did malfunction, and the system must fix it, not the caller. `rule.require.qualified-error-headers` asks every error a human reads to open with its class; a bare line (C) drops the one word that tells the reader who fixes it
- **the source kept this shape.** the onTalk and onBoot forms already print `💥 MalfunctionError:` and exit 0 when the seen mark cannot be written, for the same reason: the read landed, a side record did not

## .rework

clean: one string per site, or one exit code.

## .confidence: 80%

## .verdict

the driver's call; disputed on review (r2.nitpick.2), open for the council.

## .where

`src/domain.operations/bulletin/asBulletinWakeStdout.ts`; the wake-fault branch of `bulletin.sh` set.
