import { MalfunctionError } from 'helpful-errors';
import type { IsoTimeStamp } from 'iso-time';

import type {
  RhachetCloneSayRaw,
  RhachetCloneStoryTurn,
} from '@src/access/sdks/sdkRhachetClone';
import type { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';
import type { PhoneTextStatus } from '@src/domain.objects/phone/PhoneTextStatus';

import { asPhoneSayOutcomeOfRecord } from './asPhoneSayOutcome';
import { asPhoneSayRecord } from './asPhoneSayRecord';
import { isPhoneCloneOlderThanBundle } from './isPhoneCloneOlderThanBundle';
import { isPhoneTextInStory } from './isPhoneTextInStory';
import type { PhoneDaemonContext } from './PhoneDaemonContext';

/**
 * .what = the tail a FAULTED reason gains once the receiver's story was read and lacks the text
 * .note = it names what one read found, at that moment; it is no proof the text never lands
 */
export const PHONE_REASON_TAIL_NOT_IN_STORY =
  '; not in the receiver transcript when read';

/**
 * .what = the tail a FAULTED reason gains when the receiver's story came back with no turns at all
 * .why = rhachet links a transcript to a seat only when the transcript began after the seat spawned;
 *        a seat that resumed an older session, or one whose brain has not written yet, reads as an
 *        empty story. no turn at all proves naught either way, so the reason says no transcript was
 *        linked rather than claim the text is absent from one
 */
export const PHONE_REASON_TAIL_STORY_UNLINKED =
  '; no receiver transcript linked, so the read proves naught';

/**
 * .what = the clause a wait at an unread screen gains when the clone predates its tree's bundle
 * .note = a busy clone shows the same unread screen, so the advice waits for idle before a
 *         re-enroll, which would cut live work short
 */
export const PHONE_REASON_TAIL_BUNDLE_STALE =
  '; clone older than its bundle — its supervisor re-enrolls it once idle';

/**
 * .what = the say verdicts that leave delivery unproven: bytes were written, and no rise was seen
 * .note = `buffered` is absent on purpose: its text sits in the box, never submitted, and a late
 *         flush must never upgrade it, or a wedged box would read DELIVERED
 */
const VERDICTS_UNPROVEN: Record<string, string> = {
  absent: 'say read no rise',
  unreadable: 'say read an unreadable screen',
};

/**
 * .what = reads one say into its final phone status, with the receiver's own evidence weighed in
 * .why = rhachet's verdict reads a short window and the screen alone; two of its answers are
 *        unsure. the receiver's story settles the first, and its clone age names the second:
 *        - `absent` / `unreadable` → the story is read; the text's header on a user turn since the
 *          say began is DELIVERED, else FAULTED with what the read found: a story of no turns
 *          (no transcript linked) proves naught, and says so
 *        - `withheld: focus-unrecognized` on a clone older than its tree's bundle → the wait
 *          reason names the stale build, so the supervisor knows to re-enroll it
 *
 * .note = a story read that fails leaves the text FAULTED with the read named; the say is never
 *         retried, so a text is never said twice
 * .note = a bundle read that fails drops the stale clause and logs why; the text stays QUEUED
 */
export const getOnePhoneSayOutcomeChecked = async (
  input: {
    raw: RhachetCloneSayRaw;
    record: Pick<PhoneTextRecord, 'uuid' | 'from' | 're' | 'group'>;
    treeDir: string;
    clone: string;
    spawnedAt: IsoTimeStamp | null;
    saidSince: IsoTimeStamp;
  },
  context: Pick<PhoneDaemonContext, 'sdkClone' | 'log'>,
): Promise<
  | { status: Extract<PhoneTextStatus, 'DELIVERED'>; reason: string | null }
  | {
      status: Extract<PhoneTextStatus, 'QUEUED' | 'FAULTED'>;
      reason: string;
    }
> => {
  const said = asPhoneSayRecord({ raw: input.raw });
  const outcome = asPhoneSayOutcomeOfRecord({ record: said });

  // an unproven say: the receiver's story is the proof, or the proof of absence
  const unproven = asUnprovenReasonOfVerdict({ verdict: said.verdict });
  if (outcome.status === 'FAULTED' && unproven) {
    const read = await getOneStoryRead(input, context);
    if (read.kind === 'fault')
      return {
        status: 'FAULTED',
        reason: `${outcome.reason}; receiver transcript unreadable (${asErrorCauseText({ error: read.error })})`,
      };
    if (read.story.length === 0)
      return {
        status: 'FAULTED',
        reason: `${outcome.reason}${PHONE_REASON_TAIL_STORY_UNLINKED}`,
      };
    const isFound = isPhoneTextInStory({
      story: read.story,
      record: input.record,
      saidSince: input.saidSince,
    });
    if (isFound)
      return {
        status: 'DELIVERED',
        reason: `confirmed by transcript (${unproven})`,
      };
    return {
      status: 'FAULTED',
      reason: `${outcome.reason}${PHONE_REASON_TAIL_NOT_IN_STORY}`,
    };
  }

  // a wait at an unread screen: name a stale build, when the clone's age is known
  if (isPhoneSayWithheldAtUnreadScreen({ said })) {
    const bundleWrittenAt = await getOneBundleWrittenAtOrNull(input, context);
    const isStale = isPhoneCloneOlderThanBundle({
      spawnedAt: input.spawnedAt,
      bundleWrittenAt,
    });
    if (isStale === true)
      return {
        status: 'QUEUED',
        reason: `${outcome.reason}${PHONE_REASON_TAIL_BUNDLE_STALE}`,
      };
  }

  return outcome;
};

/**
 * .what = the proof a story read is owed for this verdict, or null when the verdict is sure
 * .why = a verdict absent from the unproven set, or no verdict at all, spends no story read
 */
const asUnprovenReasonOfVerdict = (input: {
  verdict: string | null;
}): string | null =>
  input.verdict === null ? null : (VERDICTS_UNPROVEN[input.verdict] ?? null);

/**
 * .what = whether rhachet withheld the say at a screen it could not read
 * .why = the stale clause keys on rhachet's own slugs, never on the reason text this repo
 *        renders, so a reword of that text can not move the clause
 */
const isPhoneSayWithheldAtUnreadScreen = (input: {
  said: ReturnType<typeof asPhoneSayRecord>;
}): boolean =>
  !input.said.isExitClean &&
  input.said.reachState !== 'DEAD' &&
  input.said.reachState !== 'DEAF' &&
  input.said.verdict === 'withheld' &&
  input.said.reason === 'focus-unrecognized';

/**
 * .what = reads the receiver's story, or the malfunction that kept it unread
 * .why = a story that can not be read is a fact the reason names, not a crash; a defect in the
 *        read still throws
 */
const getOneStoryRead = async (
  input: { treeDir: string; clone: string },
  context: Pick<PhoneDaemonContext, 'sdkClone'>,
): Promise<
  | { kind: 'story'; story: RhachetCloneStoryTurn[] }
  | { kind: 'fault'; error: MalfunctionError }
> => {
  try {
    const story = await context.sdkClone.getAllStoryTurns({
      treeDir: input.treeDir,
      clone: input.clone,
    });
    return { kind: 'story', story };
  } catch (error) {
    if (error instanceof MalfunctionError) return { kind: 'fault', error };
    throw error;
  }
};

/**
 * .what = when the tree's bundle was last written, or null when the read faults
 * .why = the age only adds a clause; a system fault here must never change the fate of a say
 *        that did not land, so it is logged and the clause is dropped. a defect still throws
 */
const getOneBundleWrittenAtOrNull = async (
  input: { treeDir: string; record: Pick<PhoneTextRecord, 'uuid'> },
  context: Pick<PhoneDaemonContext, 'sdkClone' | 'log'>,
): Promise<IsoTimeStamp | null> => {
  try {
    return await context.sdkClone.getOneBundleWrittenAt({
      treeDir: input.treeDir,
    });
  } catch (error) {
    if (!(error instanceof MalfunctionError)) throw error;
    context.log(
      `text ${input.record.uuid}: bundle age unread, stale clause dropped (${asErrorCauseText({ error })})`,
    );
    return null;
  }
};

/**
 * .what = a malfunction's own words: no class header, no metadata
 * .why = a reason line names the cause. helpful-errors writes the class header and the metadata
 *        (tree path, stderr) into `.message`; both are noise to the sender, and stay in the log
 */
const asErrorCauseText = (input: { error: MalfunctionError }): string =>
  input.error
    .redact(['metadata', 'cause'])
    .message.replace(/^\S+ MalfunctionError: /, '');
