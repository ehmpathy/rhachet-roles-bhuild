/////////////////////////////////////////////////////////////////////
// .what = the grove reader: the far end of one laptop's tether
//
// .why  = a laptop takes no inbound port, so it dials each grove and runs
//         this reader there. the reader offers each text spooled for that
//         laptop the moment it lands, turns each answer into a receipt, and
//         says it is alive every heartbeat
//
// .note = dependency-free on purpose: the laptop ships this very file down
//         the tether (`node -e`), so the grove needs node alone, never a
//         package of a matched version
//
// usage:
//   node phone.spool.read.mjs <spoolDir> <laptop> [heartbeatMs] [scanMs]
//
// the tether, one line per message, fields split by a tab:
//   down (stdout)  heartbeat
//                  entry <tree> <uuid> <json>
//                  caught-up                 (once, after the first scan's entries)
//   up   (stdin)   beat                      (each heartbeat, from the laptop)
//                  ack <tree> <uuid> kept
//                  ack <tree> <uuid> refused <reason>
//
// guarantee:
//   - an entry is claimed before it is offered: `<uuid>.json` is renamed to `<uuid>.offered.json`.
//     a withdraw removes only `<uuid>.json`, so of a withdraw and an offer, exactly one wins (i006)
//   - a receipt lands before its entry is removed (i014); a repeat ack is a no-op
//   - receipts are removed only once 24h old, on start and each heartbeat
//   - the reader exits once a write down the tether fails or stdin ends (i010)
//   - the reader exits once its laptop is silent for three beats: a laptop that sleeps sends no
//     fin, so its ssh can sit open for minutes with no one at the far end (i010)
//   - an entry still unacked two beats after its offer is offered again, the span doubled each
//     time up to 32 beats: a take that faulted on the laptop is tried again on a tether that
//     stays up, never only at the next dial. the take is idempotent (E5)
//   - exit 2 on a spool on a network mount, with the fix named
//   - exit 2, before any write, on a relative spool, a laptop name that is not plain, or a span
//     that is not a whole count of ms
/////////////////////////////////////////////////////////////////////

import { randomUUID } from 'node:crypto';
import {
  closeSync,
  linkSync,
  mkdirSync,
  openSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statfsSync,
  utimesSync,
  writeFileSync,
} from 'node:fs';
import { isAbsolute, join } from 'node:path';
import { createInterface } from 'node:readline';

const RECEIPT_VERSION = 1;
const RECEIPT_KEEP_MS = 24 * 60 * 60 * 1000;
const QUIET_BEATS_UP = 3;
const REOFFER_BEATS_MIN = 2;
const REOFFER_BEATS_MAX = 32;
const PATTERN_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

// filesystems where a write from another machine can reach a local scan late, or not at all
const FS_TYPES_NETWORK = {
  0x6969: 'nfs',
  0x517b: 'smb',
  0xff534d42: 'cifs',
  0xfe534d42: 'smb2',
  0x65735546: 'fuse',
};

const [spoolDir, laptop, heartbeatMsRaw, scanMsRaw] = process.argv.slice(2);
const heartbeatMs = Number(heartbeatMsRaw ?? 30000);
const scanMs = Number(scanMsRaw ?? 1000);

/**
 * .what = whether a span is a whole count of milliseconds above zero
 */
const isSpanMs = (ms) => Number.isInteger(ms) && ms > 0;

// refuse bad input before any write: a relative spool would land in whatever dir the reader runs
// in, and a shifted argv reads a grove name as the spool and a span as the laptop
if (
  !spoolDir ||
  !isAbsolute(spoolDir) ||
  !laptop ||
  !PATTERN_NAME.test(laptop) ||
  !isSpanMs(heartbeatMs) ||
  !isSpanMs(scanMs)
) {
  process.stderr.write(
    [
      '✋ ConstraintError: usage: phone.spool.read.mjs <spoolDir> <laptop> [heartbeatMs] [scanMs]',
      `   ├─ given: ${JSON.stringify(process.argv.slice(2))}`,
      '   └─ spoolDir is an absolute path; laptop a plain name; each span a whole count of ms',
      '',
    ].join('\n'),
  );
  process.exit(2);
}

const groveDir = join(spoolDir, `grove=${laptop}`);
mkdirSync(groveDir, { recursive: true });

// refuse a spool on a network mount (a004)
const fsType = FS_TYPES_NETWORK[statfsSync(groveDir).type] ?? null;
if (fsType) {
  process.stderr.write(
    [
      `✋ ConstraintError: the phone spool sits on a ${fsType} mount: ${groveDir}`,
      '   ├─ a scan there can miss or delay a text another machine writes',
      '   └─ fix: point PHONE_SPOOL_DIR at a local disk on this grove',
      '',
    ].join('\n'),
  );
  process.exit(2);
}

/**
 * .what = touch a marker file: create it if absent, else move its mtime to now
 */
const touch = (path) => {
  const at = new Date();
  try {
    utimesSync(path, at, at);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    closeSync(openSync(path, 'a'));
  }
};

/**
 * .what = the names in a dir; empty when the dir is absent
 */
const namesOf = (dir) => {
  try {
    return readdirSync(dir);
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
};

/**
 * .what = the tree dirs of this laptop's spool, each with its plain tree name
 */
const treesOf = () =>
  namesOf(groveDir)
    .filter((name) => name.startsWith('tree='))
    .filter((name) => PATTERN_NAME.test(name.slice('tree='.length)));

/**
 * .what = write one line down the tether; a failed write ends the reader (i010)
 */
const say = (line) => {
  process.stdout.write(`${line}\n`, (error) => {
    if (error) process.exit(0);
  });
};
process.stdout.on('error', () => process.exit(0));

/**
 * .what = the takenAt of one receipt file, in ms; null when it can not be read
 */
const asTakenAtMs = (path) => {
  try {
    const ms = Date.parse(JSON.parse(readFileSync(path, 'utf8')).receipt.takenAt);
    return Number.isNaN(ms) ? null : ms;
  } catch (error) {
    if (error instanceof SyntaxError || error instanceof TypeError) return null;
    if (error.code === 'ENOENT') return null;
    throw error;
  }
};

/**
 * .what = remove every receipt taken 24h ago or more; one whose age can not be read is kept
 */
const sweepReceipts = () => {
  const until = Date.now() - RECEIPT_KEEP_MS;
  for (const treeDir of treesOf())
    for (const name of namesOf(join(groveDir, treeDir))) {
      if (!name.endsWith('.receipt.json')) continue;
      const path = join(groveDir, treeDir, name);
      const takenAtMs = asTakenAtMs(path);
      if (takenAtMs === null || takenAtMs > until) continue;
      rmSync(path, { force: true });
    }
};

/**
 * .what = when the laptop last sent a line up; any line counts, a beat or an ack
 * .note = deliberate mutation: one clock, local to this reader
 */
const laptopHeard = { at: Date.now() };

/**
 * .what = one heartbeat: end a reader whose laptop went silent, else the reach marker, the receipt
 *         sweep, then the line down the tether (i009, i010)
 * .why = the silence check runs first, so a reader with no laptop never marks the grove reached
 */
const beat = () => {
  if (Date.now() - laptopHeard.at > QUIET_BEATS_UP * heartbeatMs)
    process.exit(0);
  touch(join(groveDir, '.puller'));
  sweepReceipts();
  say('heartbeat');
};

/**
 * .what = the bytes of one entry on one line; null when it is gone (withdrawn mid-scan)
 */
const asEntryLine = (path) => {
  try {
    return readFileSync(path, 'utf8').replace(/\n/g, '');
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
};

/**
 * .what = each entry this reader offered, by `<tree>/<uuid>`: when, and the span until it is due again
 * .note = deliberate mutation: the record is local to this reader's life
 */
const offersByKey = {};

/**
 * .what = whether an entry is due an offer: never offered, or unacked past its span
 */
const isOfferDue = (input) => {
  const last = offersByKey[input.key];
  return !last || input.at - last.at >= last.beats * heartbeatMs;
};

/**
 * .what = the uuid and claim of one name in a tree dir: an entry not yet claimed, one claimed by an
 *         offer, or null for any other file (a receipt, a temp file, a marker)
 */
const asEntryOfName = (name) => {
  if (name.endsWith('.receipt.json')) return null;
  if (name.endsWith('.offered.json'))
    return { uuid: name.slice(0, -'.offered.json'.length), isClaimed: true };
  if (name.endsWith('.json'))
    return { uuid: name.slice(0, -'.json'.length), isClaimed: false };
  return null;
};

/**
 * .what = claims an entry for an offer by its rename; false when a withdraw took it first (i006)
 * .why = a rename is atomic: a withdraw that removes `<uuid>.json` and this claim can not both win
 */
const claim = (input) => {
  try {
    renameSync(
      join(input.dir, `${input.uuid}.json`),
      join(input.dir, `${input.uuid}.offered.json`),
    );
    return true;
  } catch (error) {
    if (error.code === 'ENOENT') return false;
    throw error;
  }
};

/**
 * .what = offer every entry due an offer; each is claimed first (i006)
 * .note = a redial starts a fresh reader, which offers every entry again, claimed or not: the
 *         catch-up scan (i005)
 * .note = an entry still here past its span was not acked: its take faulted on the laptop, or the
 *         ack was lost. it is offered again, and its span doubles, so a text that can never be taken
 *         costs one line per 32 beats, not one per scan
 */
const scan = () => {
  const at = Date.now();
  for (const treeDir of treesOf()) {
    const tree = treeDir.slice('tree='.length);
    const dir = join(groveDir, treeDir);
    for (const name of namesOf(dir)) {
      const entry = asEntryOfName(name);
      if (!entry || !PATTERN_NAME.test(entry.uuid)) continue;
      const { uuid } = entry;
      const key = `${tree}/${uuid}`;
      if (!isOfferDue({ key, at })) continue;
      if (!entry.isClaimed && !claim({ dir, uuid })) continue;
      const json = asEntryLine(join(dir, `${uuid}.offered.json`));
      if (json === null) continue;
      const last = offersByKey[key];
      offersByKey[key] = {
        at,
        beats: last
          ? Math.min(last.beats * 2, REOFFER_BEATS_MAX)
          : REOFFER_BEATS_MIN,
      };
      say(['entry', tree, uuid, json].join('\t'));
    }
  }
};

/**
 * .what = write bytes to a temp file, then link it at the path; a receipt already there is kept
 * .why = a reader never sees half a receipt, and a repeat ack never overwrites the first answer
 */
const writeExclusive = (input) => {
  const temp = `${input.path}.tmp.${process.pid}.${randomUUID()}`;
  writeFileSync(temp, input.bytes);
  try {
    linkSync(temp, input.path);
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
  } finally {
    rmSync(temp, { force: true });
  }
};

/**
 * .what = an answer from the laptop: the receipt lands, then the entry goes (i014)
 */
const ack = (input) => {
  const dir = join(groveDir, `tree=${input.tree}`);
  mkdirSync(dir, { recursive: true });
  writeExclusive({
    path: join(dir, `${input.uuid}.receipt.json`),
    bytes: `${JSON.stringify({
      v: RECEIPT_VERSION,
      receipt: {
        text: { uuid: input.uuid },
        tree: input.tree,
        takenBy: laptop,
        takenAt: new Date().toJSON(),
        answer: input.answer,
        reason: input.reason,
      },
    })}\n`,
  });
  rmSync(join(dir, `${input.uuid}.offered.json`), { force: true });
  delete offersByKey[`${input.tree}/${input.uuid}`];
};

// the answers come up the tether, one per line; a malformed line is dropped, never acted on
createInterface({ input: process.stdin })
  .on('line', (line) => {
    laptopHeard.at = Date.now();
    const [verb, tree, uuid, answer, ...rest] = line.split('\t');
    if (verb !== 'ack') return;
    if (!PATTERN_NAME.test(tree ?? '') || !PATTERN_NAME.test(uuid ?? '')) return;
    if (answer !== 'kept' && answer !== 'refused') return;
    ack({
      tree,
      uuid,
      answer: answer === 'kept' ? 'KEPT' : 'REFUSED',
      reason: answer === 'refused' ? rest.join('\t') || 'no reason given' : null,
    });
  })
  .on('close', () => process.exit(0));

// start: a beat says the reader is alive, then the catch-up scan and its end, then both on their spans
beat();
scan();
say('caught-up');
setInterval(scan, scanMs);
setInterval(beat, heartbeatMs);
