import {
  asPhoneExchangeLogLine,
  type PhoneExchangeLogEvent,
} from './asPhoneExchangeLogLine';

const TALLY_NONE = { found: 0, kept: 0, refused: 0, unreadable: 0, faulted: 0 };

const TEST_CASES: {
  description: string;
  given: PhoneExchangeLogEvent;
  expect: { line: string };
}[] = [
  {
    description: '[case1] a second exchange beside a live one',
    given: { kind: 'exchange.already', pid: 5151 },
    expect: {
      line: 'an exchange already runs (pid 5151); to reconcile it: rhx phone.daemon set',
    },
  },
  {
    description: '[case2] a second exchange whose rival lock names no pid',
    given: { kind: 'exchange.already', pid: null },
    expect: {
      line: 'an exchange already runs (pid unknown); to reconcile it: rhx phone.daemon set',
    },
  },
  {
    description: '[case3] the exchange comes up',
    given: { kind: 'exchange.up', pid: 5151 },
    expect: { line: 'exchange up (pid 5151)' },
  },
  {
    description: '[case4] the exchange goes down',
    given: { kind: 'exchange.down', pid: 5151 },
    expect: { line: 'exchange down (pid 5151)' },
  },
  {
    description: '[case5] a reconcile that threw',
    given: { kind: 'reconcile.failed', cause: 'Error: EACCES' },
    expect: {
      line: 'reconcile failed: Error: EACCES; the next reconcile tries again: rhx phone.daemon set',
    },
  },
  {
    description: '[case6] a reconcile that left one tether',
    given: { kind: 'reconcile.done', tethers: 1, opened: 1, closed: 0 },
    expect: { line: 'reconcile: 1 tether; opened 1, closed 0' },
  },
  {
    description: '[case7] a reconcile that left many tethers',
    given: { kind: 'reconcile.done', tethers: 3, opened: 1, closed: 2 },
    expect: { line: 'reconcile: 3 tethers; opened 1, closed 2' },
  },
  {
    description: '[case8] a forest with no registry',
    given: {
      kind: 'forest.unread',
      cause: 'no forest registry at /home/bert/.git.forest/groves',
    },
    expect: {
      line: 'forest not read, tethers kept as they are: no forest registry at /home/bert/.git.forest/groves; check it: rhx git.grove.list',
    },
  },
  {
    description: '[case9] a forest record the list can not read',
    given: {
      kind: 'forest.record.unreadable',
      grove: 'grove-sandpine-v20260901',
    },
    expect: {
      line: 'grove-sandpine-v20260901: forest record unreadable, so no tether; re-register it, then: rhx phone.daemon set',
    },
  },
  {
    description: '[case10] a tether open whose scan found no entries',
    given: {
      kind: 'tether.open',
      grove: 'grove-sandpine-v20260901',
      tally: TALLY_NONE,
    },
    expect: {
      line: 'grove-sandpine-v20260901: tether open; scan found no entries',
    },
  },
  {
    description: '[case11] a tether open whose scan found one entry, kept',
    given: {
      kind: 'tether.open',
      grove: 'grove-sandpine-v20260901',
      tally: { ...TALLY_NONE, found: 1, kept: 1 },
    },
    expect: {
      line: 'grove-sandpine-v20260901: tether open; scan found 1 entry: 1 kept',
    },
  },
  {
    description: '[case12] a tether open whose scan found one of every outcome',
    given: {
      kind: 'tether.open',
      grove: 'grove-sandpine-v20260901',
      tally: { found: 5, kept: 2, refused: 1, unreadable: 1, faulted: 1 },
    },
    expect: {
      line: 'grove-sandpine-v20260901: tether open; scan found 5 entries: 2 kept, 1 refused, 1 unreadable left in place, 1 not taken, offered again on this tether',
    },
  },
  {
    description: '[case13] a text kept after the scan',
    given: {
      kind: 'text.kept',
      grove: 'grove-sandpine-v20260901',
      uuid: '7f3e9a02-d9b8-4e15-a6c3-71f20e4d9c05',
      tree: 'notebook',
    },
    expect: {
      line: 'grove-sandpine-v20260901: text 7f3e9a02-d9b8-4e15-a6c3-71f20e4d9c05 kept for notebook',
    },
  },
  {
    description: '[case14] a text refused after the scan',
    given: {
      kind: 'text.refused',
      grove: 'grove-sandpine-v20260901',
      uuid: '7f3e9a02-d9b8-4e15-a6c3-71f20e4d9c05',
      tree: 'notebook',
      reason: 'no clone answers to @:director in that tree',
    },
    expect: {
      line: 'grove-sandpine-v20260901: text 7f3e9a02-d9b8-4e15-a6c3-71f20e4d9c05 refused for notebook: no clone answers to @:director in that tree',
    },
  },
  {
    description: '[case15] a text whose take threw',
    given: {
      kind: 'text.faulted',
      grove: 'grove-sandpine-v20260901',
      uuid: '7f3e9a02-d9b8-4e15-a6c3-71f20e4d9c05',
      cause: 'Error: ENOSPC',
    },
    expect: {
      line: 'grove-sandpine-v20260901: text 7f3e9a02-d9b8-4e15-a6c3-71f20e4d9c05 not taken, offered again on this tether: Error: ENOSPC',
    },
  },
  {
    description: '[case16] an entry this laptop can not parse',
    given: {
      kind: 'entry.unreadable',
      grove: 'grove-sandpine-v20260901',
      cause: 'entry is not json',
      path: 'phone.spool/grove=pop-os/tree=notebook/7f3e9a02-d9b8-4e15-a6c3-71f20e4d9c05.json',
    },
    expect: {
      line: 'grove-sandpine-v20260901: entry is not json, at phone.spool/grove=pop-os/tree=notebook/7f3e9a02-d9b8-4e15-a6c3-71f20e4d9c05.json there; remove it on grove-sandpine-v20260901, and its sender can resend',
    },
  },
  {
    description: '[case17] a tether gone quiet',
    given: {
      kind: 'tether.quiet',
      grove: 'grove-sandpine-v20260901',
      quietSeconds: 91,
    },
    expect: {
      line: 'grove-sandpine-v20260901: tether quiet for 91s; closed to redial',
    },
  },
  {
    description: '[case18] a tether lost after its reader was heard',
    given: {
      kind: 'tether.lost',
      grove: 'grove-sandpine-v20260901',
      headline: 'ssh exited 255',
      redialSeconds: 2,
    },
    expect: {
      line: 'grove-sandpine-v20260901: tether lost (ssh exited 255); redial in 2s',
    },
  },
  {
    description: '[case19] a grove that never answered',
    given: {
      kind: 'tether.unanswered',
      grove: 'grove-sandpine-v20260901',
      headline: 'ssh to grove-sandpine-v20260901 timed out',
      redialSeconds: 8,
    },
    expect: {
      line: 'grove-sandpine-v20260901: no answer (ssh to grove-sandpine-v20260901 timed out); redial in 8s; or wake it: rhx git.grove.wake grove-sandpine-v20260901',
    },
  },
  {
    description: '[case19b] a grove that answered, whose reader did not start',
    given: {
      kind: 'tether.refused',
      grove: 'grove-sandpine-v20260901',
      headline:
        'the grove reader exited 2: ✋ ConstraintError: the spool dir is on a network mount',
      redialSeconds: 8,
    },
    expect: {
      line: 'grove-sandpine-v20260901: answered, but its reader did not start (the grove reader exited 2: ✋ ConstraintError: the spool dir is on a network mount); fix it on grove-sandpine-v20260901, and the redial in 8s takes it',
    },
  },
  {
    description: '[case20] a tether closed on stop',
    given: { kind: 'tether.closed', grove: 'grove-sandpine-v20260901' },
    expect: { line: 'grove-sandpine-v20260901: tether closed' },
  },
];

describe('asPhoneExchangeLogLine', () => {
  TEST_CASES.forEach((thisCase) =>
    test(thisCase.description, () => {
      const line = asPhoneExchangeLogLine(thisCase.given);
      expect(line).toEqual(thisCase.expect.line);
      expect(line).toMatchSnapshot();
    }),
  );
});
