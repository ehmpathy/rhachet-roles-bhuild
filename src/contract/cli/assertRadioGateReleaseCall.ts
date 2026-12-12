import { realpathSync } from 'fs';
import { MalfunctionError } from 'helpful-errors';

import { asRadioTreeLines } from '@src/domain.operations/radio/record/asRadioTreeLines';

const FLAGS_SEAM_READS = ['into', 'from', 'mode'];
const FLAGS_ALWAYS_READ = ['when', 'repo', 'role', 'skill', 's'];
const CALL_OWED =
  'radio-queue-drained.sh --into main|prod --from <branch> --mode plan|apply';

/**
 * .what = the flag names, shown as the command line reads them
 * .why  = a message that names `--branch` is copied into a fix as is; a bare `branch` is not
 */
const asFlagsShown = (input: { flags: string[] }): string =>
  Array.from(input.flags, (flag) => `--${flag}`).join(', ');

/**
 * .what = the flag names the call actually gave
 * .why  = the parsed args carry every declared flag, set or not; only a set one was given
 */
const getAllFlagsGiven = (input: {
  flags: Record<string, unknown>;
}): string[] =>
  Object.keys(input.flags).filter((flag) => input.flags[flag] !== undefined);

/**
 * .what = each out-of-set flag with the value the call gave, as the command line reads them
 * .why  = the message that names `--into dev` is copied into a fix as is
 */
const asSeamValuesShown = (input: {
  valuesOutOfSet: { flag: string; value: unknown }[];
}): string =>
  Array.from(
    input.valuesOutOfSet,
    (one) => `--${one.flag} ${String(one.value)}`,
  ).join(', ');

/**
 * .what = each out-of-set flag with the set of values the gate reads
 * .why  = the reader sees the valid set beside the bad value, so the fix needs no search
 */
const asSeamValueSetsShown = (input: {
  valuesOutOfSet: { flag: string; set: string[] }[];
}): string =>
  Array.from(
    input.valuesOutOfSet,
    (one) => `--${one.flag} ${one.set.join('|')}`,
  ).join(', ');

/**
 * .what = the given flags the gate does not read
 * .why  = a flag outside the two read lists means the seam and the gate drifted apart
 */
const getAllFlagsUnread = (input: { flagsGiven: string[] }): string[] =>
  input.flagsGiven.filter(
    (flag) =>
      !FLAGS_SEAM_READS.includes(flag) && !FLAGS_ALWAYS_READ.includes(flag),
  );

/**
 * .what = the seam flags whose given value falls outside the set the gate reads
 * .why  = `--into dev` or `--mode dry` would read as a call, yet the gate has no answer for it
 */
const getAllSeamValuesOutOfSet = (input: {
  flags: Record<string, unknown>;
}): { flag: string; value: unknown; set: string[] }[] =>
  [
    { flag: 'into', value: input.flags.into, set: ['main', 'prod'] },
    { flag: 'mode', value: input.flags.mode, set: ['plan', 'apply'] },
  ].filter(
    (one) => typeof one.value === 'string' && !one.set.includes(one.value),
  );

/**
 * .what = whether the cwd is the worktree root, both paths compared by their real location
 * .why  = the read keys on `cwd/.behavior`, so only the root finds the tree's records. a path
 *         that cannot be read (removed, unreadable, a symlink loop) is a malfunction that
 *         names both paths, never a raw fs error
 */
const isCwdAtTreeRoot = (input: {
  cwd: string;
  treeDir: string | null;
}): boolean => {
  if (input.treeDir === null) return false;
  try {
    return realpathSync(input.treeDir) === realpathSync(input.cwd);
  } catch (error) {
    // only a fs fault (it carries a string `code`) is this malfunction; any other error is not ours
    const isFsFault =
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      typeof error.code === 'string' &&
      'message' in error;
    if (!isFsFault) throw error;
    throw asMalfunctionTree({
      headline: 'radio-queue-drained could not read the worktree root',
      branches: [
        { label: 'ran at', text: input.cwd },
        { label: 'root', text: input.treeDir },
        { label: 'cause', text: String(error.message) },
        {
          label: 'fix',
          text: 'run the release from a worktree that still exists',
        },
      ],
    });
  }
};

/**
 * .what = a malfunction whose context rides in its message, as a tree
 * .why  = helpful-errors prints metadata as a raw json block; the dao's malfunctions carry their
 *         context in the message instead, so this reads the same beside them
 */
const asMalfunctionTree = (input: {
  headline: string;
  branches: { label: string; text: string }[];
}): MalfunctionError => {
  const width = Math.max(...input.branches.map((one) => one.label.length)) + 1;
  const lines = asRadioTreeLines({
    branches: Array.from(input.branches, (one) => ({
      line: `${`${one.label}:`.padEnd(width)} ${one.text}`,
      children: [],
    })),
  });
  return new MalfunctionError([input.headline, ...lines].join('\n'));
};

/**
 * .what = refuse a release gate call the gate cannot answer truly
 * .why  = a mis-wired seam call, or a run below the worktree root, would read no record and pass
 *         falsely; each is a malfunction (exit 1), never a pass and never a queue to drain
 *
 * .note = the three seam flags are read and checked, never required: the verdict depends on none
 * .note = the read keys on `cwd/.behavior`, so a cwd below the tree root finds no record
 */
export const assertRadioGateReleaseCall = (input: {
  flags: Record<string, unknown>;
  positionals: string[];
  cwd: string;
  treeDir: string | null;
}): void => {
  // a positional the gate does not read: the seam call is mis-wired, and must not read as a refusal
  if (input.positionals.length > 0)
    throw asMalfunctionTree({
      headline:
        'radio-queue-drained was called with a positional it does not read',
      branches: [
        { label: 'positional', text: input.positionals.join(' ') },
        { label: 'fix', text: `call it as: ${CALL_OWED}` },
      ],
    });

  // a flag the gate does not read: the two contracts drifted
  const flagsGiven = getAllFlagsGiven({ flags: input.flags });
  const flagsUnread = getAllFlagsUnread({ flagsGiven });
  if (flagsUnread.length > 0)
    throw asMalfunctionTree({
      headline: 'radio-queue-drained was called with a flag it does not read',
      branches: [
        { label: 'flag', text: asFlagsShown({ flags: flagsUnread }) },
        { label: 'reads', text: asFlagsShown({ flags: FLAGS_SEAM_READS }) },
        { label: 'fix', text: `call it as: ${CALL_OWED}` },
      ],
    });

  // a seam flag with a value outside its set
  const valuesOutOfSet = getAllSeamValuesOutOfSet({ flags: input.flags });
  if (valuesOutOfSet.length > 0)
    throw asMalfunctionTree({
      headline:
        'radio-queue-drained was called with a flag value it does not read',
      branches: [
        { label: 'flag', text: asSeamValuesShown({ valuesOutOfSet }) },
        { label: 'reads', text: asSeamValueSetsShown({ valuesOutOfSet }) },
        { label: 'fix', text: `call it as: ${CALL_OWED}` },
      ],
    });

  // a cwd below the worktree root reads no record
  const isAtRoot = isCwdAtTreeRoot({ cwd: input.cwd, treeDir: input.treeDir });
  if (!isAtRoot)
    throw asMalfunctionTree({
      headline: 'radio-queue-drained must run at the worktree root',
      branches: [
        { label: 'ran at', text: input.cwd },
        { label: 'root', text: input.treeDir ?? '(no git worktree here)' },
        {
          label: 'fix',
          text: input.treeDir
            ? `run the release from the root: cd ${input.treeDir}`
            : 'run the release from inside a git worktree, at its root',
        },
      ],
    });
};
