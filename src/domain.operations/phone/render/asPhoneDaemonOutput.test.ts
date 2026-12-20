import { given, then, useThen, when } from 'test-fns';

import type { PhoneDaemonLock } from '@src/access/daos/daoPhoneDaemon';

import { asPhoneDaemonDelOutput } from './asPhoneDaemonDelOutput';
import { asPhoneDaemonGetOutput } from './asPhoneDaemonGetOutput';
import {
  asPhoneDaemonSetOutput,
  type PhoneExchangeSeen,
} from './asPhoneDaemonSetOutput';
import { asPhoneExchangeDelOutput } from './asPhoneExchangeDelOutput';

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
  unreadable: [],
  tethers: null,
};

const GROVE_CREW = 'grove-sandpine-v20260901';
const GROVE_DOWN = 'grove-sandpine-v20261119';
const TETHERS = [
  { grove: GROVE_CREW, line: 'tether open; scan found no entries' },
  {
    grove: GROVE_DOWN,
    line: `no answer (ssh to ${GROVE_DOWN} timed out); redial in 8s; or wake it: rhx git.grove.wake ${GROVE_DOWN}`,
  },
  { grove: 'grove-sandpine-v20261201', line: null },
];

const EXCHANGE_LIVE = {
  lock: {
    path: '/home/bert/.rhachet/storage/repo=bhuild/role=dispatcher/phone.exchange/exchange.lock',
    pid: 5151,
    status: 'LIVE' as const,
  },
  logPath: LOG_PATH_EXCHANGE,
  tethers: null,
};
const EXCHANGE_DOWN = {
  lock: null,
  logPath: LOG_PATH_EXCHANGE,
  tethers: null,
};

const TEST_CASES = [
  {
    description: '[case1] get, with a live daemon and a live exchange',
    render: () =>
      asPhoneDaemonGetOutput({
        lock: LOCK_LIVE,
        logPath: LOG_PATH,
        exchange: EXCHANGE_LIVE,
      }),
    expect: {
      contains: [
        'pid: 4242',
        `exchange: LIVE, pid 5151; log: ${LOG_PATH_EXCHANGE}`,
      ],
    },
  },
  {
    description:
      '[case1b] get, a live exchange names each tether as it stands (r10 b1)',
    render: () =>
      asPhoneDaemonGetOutput({
        lock: LOCK_LIVE,
        logPath: LOG_PATH,
        exchange: { ...EXCHANGE_LIVE, tethers: TETHERS },
      }),
    expect: {
      contains: [
        `${GROVE_CREW}: tether open; scan found no entries`,
        `${GROVE_DOWN}: no answer`,
        'grove-sandpine-v20261201: no tether line yet; it dials within seconds of a start',
        'a grove not named here is not in this forest; to tether it: rhx git.grove.wake <grove>, then rhx phone.daemon set',
      ],
    },
  },
  {
    description:
      '[case1c] set, an exchange started names each grove it tethers (r10 b1)',
    render: () =>
      asPhoneDaemonSetOutput({
        lock: LOCK_LIVE,
        outcome: 'FOUND',
        logPath: LOG_PATH,
        exchange: { ...EXCHANGE_STARTED, tethers: TETHERS },
      }),
    expect: {
      contains: [
        'see each tether open: rhx phone.daemon get',
        `${GROVE_CREW}: tether open; scan found no entries`,
      ],
    },
  },
  {
    description: '[case2] get, with no daemon and no exchange',
    render: () =>
      asPhoneDaemonGetOutput({
        lock: null,
        logPath: LOG_PATH,
        exchange: EXCHANGE_DOWN,
      }),
    expect: { contains: 'start it: rhx phone.daemon set' },
  },
  {
    description:
      '[case2b] get, a live daemon whose exchange is down, as after a reboot',
    render: () =>
      asPhoneDaemonGetOutput({
        lock: LOCK_LIVE,
        logPath: LOG_PATH,
        exchange: {
          ...EXCHANGE_LIVE,
          lock: { ...EXCHANGE_LIVE.lock, status: 'STALE' as const },
        },
      }),
    expect: {
      contains:
        'exchange: DOWN; where the forest names a grove, start it: rhx phone.daemon set',
    },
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
        exchange: EXCHANGE_DOWN,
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
        exchange: {
          outcome: 'NONE',
          pid: null,
          logPath: LOG_PATH_EXCHANGE,
          unreadable: [],
          tethers: null,
        },
      }),
    expect: {
      contains: 'exchange: none; the forest names no grove to reach',
    },
  },
  {
    description:
      '[case12b] set, no grove to reach since each forest record is unreadable',
    render: () =>
      asPhoneDaemonSetOutput({
        lock: LOCK_LIVE,
        outcome: 'FOUND',
        logPath: LOG_PATH,
        exchange: {
          outcome: 'NONE',
          pid: null,
          logPath: LOG_PATH_EXCHANGE,
          unreadable: ['grove-sandpine-v20260901'],
          tethers: null,
        },
      }),
    expect: {
      contains:
        'exchange: none; the forest names no grove it can read; unreadable: grove-sandpine-v20260901; re-register each, then: rhx phone.daemon set',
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
          unreadable: [],
          tethers: null,
        },
      }),
    expect: {
      contains: [
        '💥 MalfunctionError: the exchange did not surface',
        `read why in its log: ${LOG_PATH_EXCHANGE}`,
      ],
    },
  },
  {
    description:
      '[case14] set, neither the daemon nor the exchange showed a live lock',
    render: () =>
      asPhoneDaemonSetOutput({
        lock: null,
        outcome: 'UNCONFIRMED',
        logPath: LOG_PATH,
        exchange: {
          outcome: 'UNCONFIRMED',
          pid: null,
          logPath: LOG_PATH_EXCHANGE,
          unreadable: [],
          tethers: null,
        },
      }),
    expect: {
      contains: [
        '💥 MalfunctionError: the daemon did not surface',
        `read why in its log: ${LOG_PATH_EXCHANGE}`,
      ],
    },
  },
  {
    description: '[case15] del --exchange, with no exchange',
    render: () => asPhoneExchangeDelOutput({ outcome: 'ABSENT' }),
    expect: { contains: 'exchange: DOWN; none ran on this laptop' },
  },
  {
    description: '[case16] del --exchange, the exchange stopped',
    render: () => asPhoneExchangeDelOutput({ outcome: 'STOPPED' }),
    expect: {
      contains: [
        'exchange: DOWN; every tether closed',
        'to start it again: rhx phone.daemon set',
      ],
    },
  },
  {
    description: '[case17] del --exchange, the exchange still at its close',
    render: () => asPhoneExchangeDelOutput({ outcome: 'STOPPING' }),
    expect: { contains: 'exchange: STOPPING' },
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
