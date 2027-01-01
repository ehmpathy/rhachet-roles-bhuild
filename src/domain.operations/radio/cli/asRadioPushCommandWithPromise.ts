import { RADIO_PROMISE_PUBLIC_REPO } from '../promise/RADIO_PROMISE_PUBLIC_REPO';
import type { RadioPushArgs } from './RadioPushArgs';

/**
 * .what = the push flags the reprinted command carries, in the order it prints them
 * .why = a contract test reads the push schema's keys against this list, so a flag added to the
 *        push but not to the reprint fails red instead of a re-run that silently drops it
 */
export const RADIO_PUSH_FLAGS_CARRIED = [
  'via',
  'into',
  'exid',
  'from',
  'status',
  'title',
  'description',
  'idem',
  'auth',
  'promise',
] as const;

/**
 * .what = one value, quoted for a posix shell so it re-parses byte for byte
 * .why = a title or body may hold spaces, quotes, `$`, backticks, or newlines; a single-quoted
 *        word keeps every byte literal, and an inner `'` closes, escapes, and reopens
 */
const asShellWord = (input: { value: string }): string => {
  if (/^[A-Za-z0-9@%_+=:,./-]+$/.test(input.value)) return input.value;
  return `'${input.value.split(`'`).join(`'\\''`)}'`;
};

/**
 * .what = the exact `rhx radio.task.push` command the caller ran, with a promise added
 * .why = the nudge must hand back a command that re-runs as typed, so the only act left to the
 *        caller is the check the promise vouches for
 *
 * .note = a `--promise` the caller passed is never doubled: args carry none
 */
export const asRadioPushCommandWithPromise = (input: {
  args: RadioPushArgs;
}): string => {
  const values: Record<
    (typeof RADIO_PUSH_FLAGS_CARRIED)[number],
    string | null
  > = {
    ...input.args,
    promise: RADIO_PROMISE_PUBLIC_REPO,
    // a push from a file takes its repo, title, and body from the file, so a flag beside --from
    // would trip its own clash check: the reprint names the file and drops the flags it says
    ...(input.args.from ? { into: null, exid: null } : {}),
  };
  const flags = RADIO_PUSH_FLAGS_CARRIED.flatMap((flag) => {
    const value = values[flag];
    if (value === null) return [];
    return [`--${flag} ${asShellWord({ value })}`];
  });
  return ['rhx radio.task.push', ...flags].join(' ');
};
