/**
 * .what = cli entry point for the phone.daemon skill
 * .why  = one daemon per tree carries every clone's texts; a human may check it, start it, or
 *         stop it, and `phone.text set` starts it on its own
 *
 * usage:
 *   phone.daemon get     is a daemon live in this tree?
 *   phone.daemon set     find the live daemon, or start one
 *   phone.daemon del     stop it; no text is lost
 *   phone.daemon run     the loop itself (what `set` starts, detached)
 *   phone.daemon exchange  this laptop's exchange (what `set` starts, detached)
 *
 * guarantee:
 *   - one daemon per tree, owned by a lock; a second start is a no-op
 *   - `set` also findserts this laptop's exchange: where the forest names a grove, one exchange
 *     keeps one outbound tether to each, and a live one is told to reconcile (i012, F23, F24)
 *   - a tree's daemon exits after a long idle; the exchange wakes it when a text lands for it
 *   - the files are the queue: a stop or a crash loses no text
 */
import type { IsoDuration } from 'iso-time';
import { z } from 'zod';

import { daoPhoneExchange } from '@src/access/daos/daoPhoneExchange';
import { delPhoneDaemon } from '@src/domain.operations/phone/daemon/delPhoneDaemon';
import { genPhoneDaemon } from '@src/domain.operations/phone/daemon/genPhoneDaemon';
import { getOnePhoneDaemon } from '@src/domain.operations/phone/daemon/getOnePhoneDaemon';
import { runPhoneDaemon } from '@src/domain.operations/phone/daemon/runPhoneDaemon';
import { genPhoneExchange } from '@src/domain.operations/phone/exchange/genPhoneExchange';
import { runPhoneExchange } from '@src/domain.operations/phone/exchange/runPhoneExchange';
import type { PhoneTetherSpans } from '@src/domain.operations/phone/exchange/runPhoneTether';
import { asPhoneDaemonDelOutput } from '@src/domain.operations/phone/render/asPhoneDaemonDelOutput';
import { asPhoneDaemonGetOutput } from '@src/domain.operations/phone/render/asPhoneDaemonGetOutput';
import { asPhoneDaemonSetOutput } from '@src/domain.operations/phone/render/asPhoneDaemonSetOutput';
import { getOnePhoneTreeDirOfCwd } from '@src/domain.operations/phone/tree/getOnePhoneTreeDirOfCwd';
import { getCliArgs } from '@src/infra/cli';
import { genProcessHangupHandlers } from '@src/infra/process/genProcessHangupHandlers';
import { genProcessStopHandlers } from '@src/infra/process/genProcessStopHandlers';

import { assertPhoneVerbKnown } from './phone/assertPhoneVerbKnown';
import { getPhoneContextFromEnv } from './phone/getPhoneContextFromEnv';
import { getPhoneDaemonProgram } from './phone/getPhoneDaemonProgram';
import { getPhoneExchangeContextFromEnv } from './phone/getPhoneExchangeContextFromEnv';
import { getPhoneExchangeProgram } from './phone/getPhoneExchangeProgram';
import { withPhoneRefusalVibe } from './phone/withPhoneRefusalVibe';

const schemaOfArgs = z.object({
  named: z.object({
    help: z.boolean().optional(),
    h: z.boolean().optional(),

    // rhachet passthrough args (optional, ignored)
    repo: z.string().optional(),
    role: z.string().optional(),
    skill: z.string().optional(),
    s: z.string().optional(),
  }),
  ordered: z.array(z.string()).default([]),
});

const HELP_TEXT = `
🦫 here's the daemon

💧 phone.daemon --help
   └─ usage
      ├─ phone.daemon get   is a daemon live in this tree?
      ├─ phone.daemon set   find the live daemon, or start one
      └─ phone.daemon del   stop it; no text is lost
`.trim();

const _cliPhoneDaemon = async (): Promise<void> => {
  const { named, ordered } = getCliArgs({ schema: schemaOfArgs });
  const verb = ordered[0] ?? null;

  // handle --help, or an absent verb
  if (named.help || named.h || !verb) {
    console.log(HELP_TEXT);
    return;
  }

  // refuse a verb the phone does not know, before any tree lookup; `run` and `exchange` are the
  // loops the detached starts call, so they are known but left out of the usage a human reads
  assertPhoneVerbKnown({
    skill: 'phone.daemon',
    verb,
    known: ['get', 'set', 'del', 'run', 'exchange'],
    usage: ['get', 'set', 'del'],
  });

  // the exchange itself, as the detached start runs it; it serves every tree, so no tree lookup
  if (verb === 'exchange') {
    await runPhoneExchangeOfEnv();
    return;
  }
  const treeDir = getOnePhoneTreeDirOfCwd();

  // the loop itself, as the detached start runs it
  if (verb === 'run') {
    await runPhoneDaemon(
      { treeDir, tick: DAEMON_TICK, idleExit: DAEMON_IDLE_EXIT },
      getPhoneContextFromEnv({ env: process.env, roster: 'live' }),
    );
    return;
  }

  // read
  if (verb === 'get') {
    console.log(asPhoneDaemonGetOutput(await getOnePhoneDaemon({ treeDir })));
    return;
  }

  // find or start, and say what was seen; an unconfirmed start is a malfunction, exit 1
  if (verb === 'set') {
    const { lock, outcome } = await genPhoneDaemon({
      treeDir,
      spawn: getPhoneDaemonProgram(),
    });
    const { logPath } = await getOnePhoneDaemon({ treeDir });

    // and this laptop's exchange: told to reconcile, started, or none owed (i012, F23, F24)
    const { context, exchangeDir } = getPhoneExchangeContextFromEnv({
      env: process.env,
      log: () => undefined,
    });
    const exchange = await genPhoneExchange(
      { exchangeDir, spawn: getPhoneExchangeProgram({ cwd: treeDir }) },
      context,
    );
    console.log(
      asPhoneDaemonSetOutput({
        lock,
        outcome,
        logPath,
        exchange: {
          outcome: exchange.outcome,
          pid: exchange.lock?.pid ?? null,
          logPath: daoPhoneExchange.getOneLogPath({ exchangeDir }),
        },
      }),
    );
    if (outcome === 'UNCONFIRMED' || exchange.outcome === 'UNCONFIRMED')
      process.exitCode = 1;
    return;
  }

  // stop, and say whether it is gone yet
  const { outcome } = await delPhoneDaemon({ treeDir });
  console.log(asPhoneDaemonDelOutput({ outcome }));
};

/**
 * .what = the daemon's poll span, and the quiet span before it exits (F15)
 */
const DAEMON_TICK: IsoDuration = { seconds: 3 };
const DAEMON_IDLE_EXIT: IsoDuration = { minutes: 30 };

/**
 * .what = the exchange's tether spans
 * .why = a heartbeat each 30s tells each side the other lives (i010); a scan each second keeps a
 *        text's wait short at a local `stat` per tree dir; a redial backs off from 1s to 60s; three
 *        silent heartbeats close a tether to redial it, past ssh's own keepalive
 */
const EXCHANGE_SPANS: PhoneTetherSpans = {
  heartbeatMs: 30_000,
  scanMs: 1_000,
  redialMinMs: 1_000,
  redialMaxMs: 60_000,
  quietBeats: 3,
};

/**
 * .what = runs this laptop's exchange until SIGTERM or SIGINT; SIGHUP reconciles its tethers
 * .why = the detached process `phone.daemon set` starts; its stdout is the exchange's log
 */
const runPhoneExchangeOfEnv = async (): Promise<void> => {
  const pid = process.pid;
  const { context, exchangeDir } = getPhoneExchangeContextFromEnv({
    env: process.env,
    log: (line) => console.log(`[${pid}] ${line}`),
  });
  const handlers: { delAll: () => void } = { delAll: () => undefined }; // .note = deliberate mutation: the handlers bound below
  try {
    await runPhoneExchange(
      {
        exchangeDir,
        pid,
        spans: EXCHANGE_SPANS,
        signals: {
          onReconcile: (handler) => {
            const { delHandlers } = genProcessHangupHandlers({
              onHangup: handler,
            });
            const delPrior = handlers.delAll;
            handlers.delAll = () => {
              delPrior();
              delHandlers();
            };
          },
          onStop: (handler) => {
            const { delHandlers } = genProcessStopHandlers({ onStop: handler });
            const delPrior = handlers.delAll;
            handlers.delAll = () => {
              delPrior();
              delHandlers();
            };
          },
        },
      },
      context,
    );
  } finally {
    handlers.delAll();
  }
};

export const cliPhoneDaemon = withPhoneRefusalVibe(_cliPhoneDaemon);
