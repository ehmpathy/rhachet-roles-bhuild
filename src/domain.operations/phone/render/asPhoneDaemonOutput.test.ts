import { given, then, useThen, when } from 'test-fns';

import type { PhoneDaemonLock } from '@src/access/daos/daoPhoneDaemon';

import { asPhoneDaemonDelOutput } from './asPhoneDaemonDelOutput';
import { asPhoneDaemonGetOutput } from './asPhoneDaemonGetOutput';
import { asPhoneDaemonSetOutput } from './asPhoneDaemonSetOutput';

const LOG_PATH =
  '/home/bert/.rhachet/storage/repo=bhuild/role=dispatcher/phone.daemon/grove.log';
const LOCK_LIVE: PhoneDaemonLock = {
  path: '/home/bert/.rhachet/storage/repo=bhuild/role=dispatcher/phone.daemon/daemon.lock',
  pid: 4242,
  state: 'LIVE',
  protocol: 2,
  version: '0.27.0',
};

const GROVE = 'bert-laptop';

const TEST_CASES = [
  {
    description: '[case10] set, a start that took over an older release',
    render: () =>
      asPhoneDaemonSetOutput({
        lock: LOCK_LIVE,
        outcome: 'STARTED',
        logPath: LOG_PATH,
        grove: GROVE,
        trees: 4,
        tookOver: { pid: 3131, version: '0.26.0' },
      }),
    expect: { contains: 'took over: pid 3131, version 0.26.0' },
  },
  {
    description: '[case1] get, with a live daemon',
    render: () =>
      asPhoneDaemonGetOutput({
        lock: LOCK_LIVE,
        logPath: LOG_PATH,
        grove: GROVE,
        treeDirs: [
          '/home/bert/git/sandpine/_worktrees/svc-lessons.beav.feat-book-a-lesson',
          '/home/bert/git/sandpine/_worktrees/infrastructure.beav.fix-wetsuit-sizes',
        ],
        receivers: [],
      }),
    expect: {
      contains: [
        'pid: 4242',
        'grove: bert-laptop',
        'version: 0.27.0',
        'trees: 2 registered',
        'svc-lessons.beav.feat-book-a-lesson',
        'infrastructure.beav.fix-wetsuit-sizes',
      ],
    },
  },
  {
    description: '[case2] get, with no daemon',
    render: () =>
      asPhoneDaemonGetOutput({
        lock: null,
        logPath: LOG_PATH,
        grove: GROVE,
        treeDirs: [],
        receivers: [],
      }),
    expect: { contains: 'start it: rhx phone.daemon set' },
  },
  {
    description: '[case3] set, a live daemon found',
    render: () =>
      asPhoneDaemonSetOutput({
        lock: LOCK_LIVE,
        outcome: 'FOUND',
        logPath: LOG_PATH,
        grove: GROVE,
        trees: 4,
        tookOver: null,
      }),
    expect: { contains: 'the daemon already swims' },
  },
  {
    description: '[case4] set, a daemon started',
    render: () =>
      asPhoneDaemonSetOutput({
        lock: LOCK_LIVE,
        outcome: 'STARTED',
        logPath: LOG_PATH,
        grove: GROVE,
        trees: 4,
        tookOver: null,
      }),
    expect: { contains: 'the daemon dives in' },
  },
  {
    description: '[case5] set, a daemon spawned that never showed a live lock',
    render: () =>
      asPhoneDaemonSetOutput({
        lock: null,
        outcome: 'UNCONFIRMED',
        logPath: LOG_PATH,
        grove: GROVE,
        trees: 4,
        tookOver: null,
      }),
    expect: {
      contains: [
        '💥 MalfunctionError: the daemon did not surface',
        '🦫 bummer, the daemon did not surface',
        'read why in its log',
      ],
    },
  },
  {
    description: '[case6] del, with no daemon',
    render: () => asPhoneDaemonDelOutput({ outcome: 'ABSENT' }),
    expect: { contains: 'the daemon already rests' },
  },
  {
    description: '[case7] del, the daemon stopped',
    render: () => asPhoneDaemonDelOutput({ outcome: 'STOPPED' }),
    expect: { contains: 'the daemon climbs out' },
  },
  {
    description: '[case8] del, the daemon still mid-say',
    render: () => asPhoneDaemonDelOutput({ outcome: 'STOPPING' }),
    expect: { contains: 'state: STOPPING' },
  },
  {
    description: '[case9] get, a stale lock a dead daemon left behind',
    render: () =>
      asPhoneDaemonGetOutput({
        lock: { ...LOCK_LIVE, state: 'STALE' },
        logPath: LOG_PATH,
        grove: GROVE,
        treeDirs: [
          '/home/bert/git/sandpine/_worktrees/svc-lessons.beav.feat-book-a-lesson',
        ],
        receivers: [],
      }),
    expect: { contains: ['state: DOWN', 'start it: rhx phone.daemon set'] },
  },
  {
    description:
      '[case11] get, a live daemon with one receiver heard and one at rest with its fix',
    render: () =>
      asPhoneDaemonGetOutput({
        lock: LOCK_LIVE,
        logPath: LOG_PATH,
        grove: GROVE,
        treeDirs: [
          '/home/bert/git/sandpine/_worktrees/svc-lessons.beav.feat-book-a-lesson',
        ],
        receivers: [
          {
            receiver: { adapter: 'slack', reach: 'phone://slack=sandpine' },
            status: { status: 'LIVE', why: null, fix: null },
          },
          {
            receiver: { adapter: 'slack', reach: 'phone://slack=tidepool' },
            status: {
              status: 'RESTING',
              why: 'no slack app token for phone://slack=tidepool',
              fix: 'a human runs: rhx phone.auth gen --reach phone://slack=tidepool',
            },
          },
        ],
      }),
    expect: {
      contains: [
        'receivers: 2 registered',
        'phone://slack=sandpine: replies heard',
        'phone://slack=tidepool: RESTING; replies not heard',
        'why: no slack app token for phone://slack=tidepool',
        'fix: a human runs: rhx phone.auth gen --reach phone://slack=tidepool',
      ],
    },
  },
  {
    description: '[case12] get, a down daemon with a receiver registered',
    render: () =>
      asPhoneDaemonGetOutput({
        lock: null,
        logPath: LOG_PATH,
        grove: GROVE,
        treeDirs: [],
        receivers: [
          {
            receiver: { adapter: 'slack', reach: 'phone://slack=sandpine' },
            status: null,
          },
        ],
      }),
    expect: {
      contains: [
        'receivers: 1 registered',
        'phone://slack=sandpine: not heard; the daemon is down',
      ],
    },
  },
  {
    description: '[case13] get, a live daemon yet to start a receiver',
    render: () =>
      asPhoneDaemonGetOutput({
        lock: LOCK_LIVE,
        logPath: LOG_PATH,
        grove: GROVE,
        treeDirs: [],
        receivers: [
          {
            receiver: { adapter: 'slack', reach: 'phone://slack=sandpine' },
            status: null,
          },
        ],
      }),
    expect: { contains: 'phone://slack=sandpine: not yet started' },
  },
];

describe('asPhoneDaemon*Output', () => {
  TEST_CASES.map((thisCase) =>
    given(thisCase.description, () => {
      when('[t0] the output is rendered', () => {
        const rendered = useThen('it renders', () => ({
          output: thisCase.render(),
        }));

        then('it names what was observed', () => {
          [thisCase.expect.contains]
            .flat()
            .map((fact) => expect(rendered.output).toContain(fact));
        });

        then('it matches the snapshot', () => {
          expect(rendered.output).toMatchSnapshot();
        });
      });
    }),
  );
});
