import {
  asIsoTimeStamp,
  type IsoDurationShape,
  type IsoTimeStamp,
} from 'iso-time';

/**
 * .what = the instant a record's age is read from: its age file's stamp, or its file's last write
 */
export type RadioTaskRecordAgeBy = 'heldAt' | 'file mtime';

/**
 * .what = a queued record's age: the instant it is read from, the span since, and which source named it
 */
export type RadioTaskRecordAge = {
  since: IsoTimeStamp;
  age: IsoDurationShape;
  ageBy: RadioTaskRecordAgeBy;
};

/**
 * .what = how long a queued record has waited, from the two instants the dao can name: the first
 *         queue its age file stamped, and the record file's last write
 * .why = the age file is the truth; the last write is the fallback for a record a prior version
 *        queued, and reads late, never early: the fallback delays a block, never hastens it; the
 *        record's next write stamps an age file from that same last write, so a rewrite never restarts it
 *
 * .note = whole seconds, floored: a `since` after `now` (a skewed clock) reads as an age of zero
 */
export const asRadioTaskRecordAge = (input: {
  heldAt: string | null;
  writtenAt: IsoTimeStamp;
  now: IsoTimeStamp;
}): RadioTaskRecordAge => {
  // the age file's stamp when it names a valid instant; else the last write
  const heldAtMs =
    input.heldAt === null ? Number.NaN : Date.parse(input.heldAt);
  const isHeldAtValid = Number.isFinite(heldAtMs);
  const sinceSec = Math.floor(
    (isHeldAtValid ? heldAtMs : Date.parse(input.writtenAt)) / 1000,
  );

  // the age, in whole seconds, floored at zero
  const nowSec = Math.floor(Date.parse(input.now) / 1000);
  return {
    since: asIsoTimeStamp(new Date(sinceSec * 1000)),
    age: { seconds: Math.max(0, nowSec - sinceSec) },
    ageBy: isHeldAtValid ? 'heldAt' : 'file mtime',
  };
};
