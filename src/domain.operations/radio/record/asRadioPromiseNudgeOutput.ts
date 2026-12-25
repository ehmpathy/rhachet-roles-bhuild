import type { RadioTaskRecord } from '@src/domain.objects/RadioTaskRecord';

import { asRadioPushCommandWithPromise } from '../cli/asRadioPushCommandWithPromise';
import type { RadioPushArgs } from '../cli/RadioPushArgs';
import { asRadioTaskRepoSlug } from './asRadioTaskRepoSlug';
import { asRadioTreeLines } from './asRadioTreeLines';

type RadioTreeBranch = { line: string; children: string[] };

/**
 * .what = the three kinds of private detail the checklist names
 * .why = the caller checks its own text against a short, fixed list; a list it can read in one
 *        glance is one it actually reads before the re-run
 *
 * .note = the knowledge is the leak, never the pointer: a path or a name tells an outsider
 *         little, and leads a reader with access back to the source
 */
const CHECKLIST = [
  'secret sauce: the methods, designs, or strategy that give the source its edge',
  'domain distillates: its private terms, models, or rules, spelled out',
  'customer, revenue, or other business detail',
];

/**
 * .what = the tip on how to keep an example once its private detail is out
 * .why = a caller told only what to cut tends to cut the example whole, and the task loses the
 *        case that made it clear; a stand-in business keeps the case and leaks naught
 */
const TIP_LINES = [
  '🥥 did you know?',
  ...asRadioTreeLines({
    branches: [
      {
        line: 'you can recast a private example as one from a seaturtle surf school, or a beaver camp getaway',
        children: [],
      },
      {
        line: 'e.g., "a customer books a job" → "a surfer books a lesson"',
        children: [],
      },
    ],
  }),
];

/**
 * .what = the branches for a body this push did not pass, carried from an earlier push
 * .why = a --promise vouches only for text it came with; the inherited body is dropped now,
 *        and the caller picks: status alone, or the body re-passed once checked
 */
const asInheritedBranches = (input: {
  record: RadioTaskRecord;
  recordPath: string;
}): RadioTreeBranch[] => [
  {
    line: `this record carries a body from an earlier push, at ${input.recordPath}`,
    children: ['a --promise here cannot vouch it; that body is dropped now'],
  },
  ...(input.record.status !== null
    ? [
        {
          line: 'to send status alone: re-run the same command, as you ran it',
          children: [],
        },
      ]
    : []),
  {
    line: 'to send the body too: check it (none of the three below), then re-pipe it into the command below',
    children: [],
  },
];

/**
 * .what = the branch for held updates that wait behind this push on its issue
 * .why = a dropped claim strands its deliver; the nudge names it, so no strand goes unseen
 */
const asBehindBranches = (input: {
  record: RadioTaskRecord;
  behind: number;
  deliverNeedsClaim: boolean;
}): RadioTreeBranch[] => {
  if (input.behind === 0) return [];
  const count =
    input.behind === 1
      ? `1 update waits behind it on #${input.record.exid}`
      : `${input.behind} updates wait behind it on #${input.record.exid}`;
  const claim = input.deliverNeedsClaim
    ? '; its deliver needs this claim first'
    : '';
  // the backlog sends oldest first, so a re-run's new claim lands after the held deliver
  const children = input.deliverNeedsClaim
    ? [
        'a re-run sends that deliver first, and it is refused; push the deliver again once the claim lands',
      ]
    : [];
  return [{ line: `${count}${claim}`, children }];
};

/**
 * .what = the 🦫 nudge a push gets when its text would go to a public repo with no promise
 * .why = the text cannot be taken back once public, so the push stops before the send and
 *        names the check the promise vouches for, with the exact command to re-run once checked
 *
 * .note = layout: the backlog the push carried (if any), the tree, the tip, then the command
 *         flush-left as the last line. a rail would prefix each line of a multi-line body, and a
 *         railed body would re-run changed; flush-left, it copies and re-runs byte for byte
 */
export const asRadioPromiseNudgeOutput = (input: {
  record: RadioTaskRecord;
  recordPath: string;
  args: RadioPushArgs;
  behind: number;
  deliverNeedsClaim: boolean;
  backlogBranches: RadioTreeBranch[];
}): string => {
  const { record, args } = input;
  const isInherited = args.description === null && record.description !== null;
  const isStdin = args.description === '@stdin' || isInherited;
  // a claim or deliver that carries a note is blocked whole; its status alone needs no promise
  const isStatusWithText = args.status !== null && args.description !== null;

  // the command to re-run: the push as typed, its body re-passed, and the promise
  const command = asRadioPushCommandWithPromise({
    args: isInherited ? { ...args, description: '@stdin' } : args,
  });

  // the tree: repo, the inherited body, the strand, the checklist, the link, the re-run
  const branches: RadioTreeBranch[] = [
    {
      line: `repo: ${asRadioTaskRepoSlug({ repo: record.repo })} (public)`,
      children: [],
    },
    ...(isInherited ? asInheritedBranches(input) : []),
    ...asBehindBranches({
      record,
      behind: input.behind,
      deliverNeedsClaim: input.deliverNeedsClaim,
    }),
    ...(isStatusWithText
      ? [
          {
            line: 'to send status alone: re-run it without --description',
            children: [],
          },
        ]
      : []),
    { line: 'the title and body must hold none of', children: CHECKLIST },
    {
      line: 'do link the source, by path and name (e.g., tree xyz of svc abc)',
      children: ['whoever has access can then track down the original'],
    },
    ...(isStdin && !isInherited
      ? [
          {
            line: 're-pipe the checked body into the command below',
            // the piped body is gone from the shell; its record file still holds it
            children: [`the body this push piped: ${input.recordPath}`],
          },
        ]
      : []),
    {
      // scoped to this push: a backlog above it may have just gone out. a body piped from
      // stdin is gone from the shell, so the command runs only with it piped back in
      line: isStdin
        ? 'this push: naught sent, naught queued; once checked, run the command below with the body piped in'
        : 'this push: naught sent, naught queued; once checked, re-run the command below',
      children: [],
    },
  ];

  // the backlog first, then the nudge, then the tip, then the command as the last line
  const backlog = input.backlogBranches.length
    ? [
        '🌊 the backlog',
        ...asRadioTreeLines({ branches: input.backlogBranches }),
        '',
      ]
    : [];
  return [
    ...backlog,
    '🦫 hold up — this task goes to a public repo',
    ...asRadioTreeLines({ branches }),
    '',
    ...TIP_LINES,
    '',
    command,
  ].join('\n');
};
