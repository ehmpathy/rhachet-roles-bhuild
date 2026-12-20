import { given, then, useThen, when } from 'test-fns';

import type { PhoneDaemonLock } from '@src/access/daos/daoPhoneDaemon';

import { asPhoneDaemonDelOutput } from './asPhoneDaemonDelOutput';
import { asPhoneDaemonGetOutput } from './asPhoneDaemonGetOutput';
import {
  asPhoneDaemonSetOutput,
  type PhoneExchangeSeen,
} from './asPhoneDaemonSetOutput';

const LOG_PATH =
  '/sandpine/svc-lessons/.agent/.cache/repo=bhuild/role=dispatcher/skill=phone.daemon/daemon.log';
const LOCK_LIVE: PhoneDaemonLock = {
  path: '/sandpine/svc-lessons/.agent/.cache/repo=bhuild/role=dispatcher/skill=phone.daemon/daemon.lock',
  pid: 4242,
  state: 'LIVE',
};
const LOG_PATH_EXCHANGE =
  '/home/bert/.rhachet/storage/repo=bhuild/role=dispatcher/phone.exchange/exchange.log';
const EXCHANGE_STARTED: PhoneExchangeSeen = {
  outcome: 'STARTED',
  pid: 5151,
  logPath: LOG_PATH_EXCHANGE,
};

const TEST_CASES = [
  {
    description: '[case1] get, with a live daemon',
    render: () =>
      asPhoneDaemonGetOutput({ lock: LOCK_LIVE, logPath: LOG_PATH }),
    expect: { contains: 'pid: 4242' },
  },
  {
    description: '[case2] get, with no daemon',
    render: () => asPhoneDaemonGetOutput({ lock: null, logPath: LOG_PATH }),
    expect: { contains: 'start it: rhx phone.daemon set' },
  },
  {
    description: '[case3] set, a live daemon found',
    render: () =>
      asPhoneDaemonSetOutput({
        lock: LOCK_LIVE,
        outcome: 'FOUND',
        logPath: LOG_PATH,
        exchange: EXCHANGE_STARTED,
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
        exchange: EXCHANGE_STARTED,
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
        exchange: EXCHANGE_STARTED,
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
      }),
    expect: { contains: ['state: DOWN', 'start it: rhx phone.daemon set'] },
  },
  {
    description: '[case10] set, a live exchange told to reconcile (F23)',
    render: () =>
      asPhoneDaemonSetOutput({
        lock: LOCK_LIVE,
        outcome: 'FOUND',
        logPath: LOG_PATH,
        exchange: { ...EXCHANGE_STARTED, outcome: 'RECONCILED' },
      }),
    expect: {
      contains:
        'exchange: LIVE, pid 5151; told to reconcile its tethers with the forest',
    },
  },
  {
    description: '[case11] set, an exchange started (i012)',
    render: () =>
      asPhoneDaemonSetOutput({
        lock: LOCK_LIVE,
        outcome: 'FOUND',
        logPath: LOG_PATH,
        exchange: EXCHANGE_STARTED,
      }),
    expect: {
      contains:
        'exchange: LIVE, pid 5151; started, it tethers each grove in the forest',
    },
  },
  {
    description: '[case12] set, no grove in the forest to reach (F24)',
    render: () =>
      asPhoneDaemonSetOutput({
        lock: LOCK_LIVE,
        outcome: 'FOUND',
        logPath: LOG_PATH,
        exchange: { outcome: 'NONE', pid: null, logPath: LOG_PATH_EXCHANGE },
      }),
    expect: {
      contains: 'exchange: none; the forest names no grove to reach',
    },
  },
  {
    description:
      '[case13] set, an exchange spawned that never showed a live lock',
    render: () =>
      asPhoneDaemonSetOutput({
        lock: LOCK_LIVE,
        outcome: 'FOUND',
        logPath: LOG_PATH,
        exchange: {
          outcome: 'UNCONFIRMED',
          pid: null,
          logPath: LOG_PATH_EXCHANGE,
        },
      }),
    expect: {
      contains: [
        '💥 MalfunctionError: the exchange did not surface',
        `read why in its log: ${LOG_PATH_EXCHANGE}`,
      ],
    },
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
