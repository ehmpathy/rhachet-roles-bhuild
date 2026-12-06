import { spawn } from 'child_process';
import fs from 'fs';
import { MalfunctionError } from 'helpful-errors';
import path, { basename } from 'path';
import { genTempDir, given, then, useBeforeAll, useThen, when } from 'test-fns';

import { asMaskedOfTextAliases } from '../.test/infra/asMaskedOfTextAliases';
import { asPtyCommand } from '../.test/infra/asPtyCommand';
import {
  genConsumerRepo,
  genKeyrackHome,
  genRhachetStubBin,
  genSlackLoopback,
  sanitizeOutput,
} from '../.test/infra';

/**
 * .what = acceptance journeys of a human who replies in slack, and a seat that hears it, as a consumer runs them
 * .why = proves the reply leg end to end through the built package: the grove daemon opens the socket
 *        mode connection, acks each envelope, routes a thread reply or a fresh dm line to the seat
 *        whose text it answers, drops what answers none, and never logs a token or a message body
 *
 * .note = three stand-ins, each at a seam the phone already declares:
 *         - a stub rhachet (PHONE_RHACHET_BIN) lists the seat's clone and takes each say, as in the clone suite
 *         - a loopback slack (PHONE_SLACK_API_URL), which serves the web api and the socket mode socket on
 *           the one loopback host; the sdk admits no other host than slack.com or a loopback
 *         - a real keyrack under a temp HOME, which has only the fake keys these journeys set
 *         the live slack leg is `sdkSlack.live.integration`, red with its command until a human provisions the keys
 */
jest.setTimeout(600_000);

const SERIAL_MECHANIC = '20fa7ac9-4dfc-4cbc-be9f-7685b5672a14';
const SERIAL_FOREMAN = '5b3e1d02-7a4c-4f19-9e61-0c2d8a4f7b33';
const WORKSPACE = 'phone://slack=sandpine';
const BERT = `${WORKSPACE}/member=bert`;
const RELEASES = `${WORKSPACE}/channel=releases`;

// fakes of the real shapes, never live values
const TOKEN = 'fake-slack-bot-token-replies';
const TOKEN_APP = 'xapp-fake-0000000000-replies';
const ID_BERT = 'U0FAKEBERT1';
const ID_RELEASES = 'C0FAKERELS1';
const ID_DM_OF_BERT = 'D0FAKEBERT1';
const ID_BOT = 'U0FAKEBOT01';

// the ts slack gives the seat's texts, so a reply can name its thread
const TS_TEXT_DM = '1764460800.000900';
const TS_TEXT_CHANNEL = '1764460800.000901';

interface Ran {
  stdout: string;
  stderr: string;
  exitCode: number;
}

/**
 * .what = an events_api frame of one message event, as slack's socket mode sends it
 */
const asEventFrame = (input: {
  envelopeId: string;
  channel: string;
  channelType: 'im' | 'channel';
  text: string;
  ts: string;
  threadTs?: string;
  extra?: Record<string, unknown>;
}): Record<string, unknown> => ({
  type: 'events_api',
  envelope_id: input.envelopeId,
  payload: {
    event: {
      type: 'message',
      channel: input.channel,
      channel_type: input.channelType,
      user: ID_BERT,
      text: input.text,
      ts: input.ts,
      ...(input.threadTs ? { thread_ts: input.threadTs } : {}),
      ...input.extra,
    },
  },
});

/**
 * .what = the four-line node notice the temp consumer repo's typeless rhachet.use.ts prints in each child
 * .why = a fixture artifact of genConsumerRepo, not phone output
 */
const FIXTURE_NODE_NOTICE = /\(node:\d+\) \[MODULE_TYPELESS_PACKAGE_JSON\][^\n]*(\n[^\n]*){3}\n?/g;

/**
 * .what = what the seat was told and what its thread shows, as one snapshot body, with the values
 *         that differ run to run masked
 * .why = the reply leg is the one place a human's words enter a seat's pane; a snapshot lets a
 *        reviewer see both exactly as the seat does
 */
const asReplySnapshot = (input: { told: string; read: string; readOf?: string }): string =>
  // each text alias by an ordinal of first sight, so a reply that names the wrong text shows as a diff
  asMaskedOfTextAliases({
    output: sanitizeOutput(
      ['--- told to the seat', input.told, `--- ${input.readOf ?? 'phone.text get'}`, input.read].join('\n'),
    )
      .replace(FIXTURE_NODE_NOTICE, '')
      .replace(/tree=[^/\s]+\//g, 'tree=<tree>/')
      // the heard-by notice names the temp tree, whose name carries the clock of the run
      .replace(/in tree \S+?\. /g, 'in tree <tree>. '),
  });

/**
 * .what = waits until `check` is true, or fails loud with `what`
 * .why = the daemon works on its own tick; the journey reads its effects, never a clock
 */
const getWhen = async (input: {
  what: string;
  check: () => boolean;
  seconds?: number;
}): Promise<void> => {
  for (const _attempt of Array.from({ length: (input.seconds ?? 60) * 4 })) {
    if (input.check()) return;
    await new Promise((settle) => setTimeout(settle, 250));
  }
  throw new MalfunctionError(
    `never true within ${input.seconds ?? 60}s: ${input.what}`,
    { hint: 'read the grove log under PHONE_DAEMON_DIR for what the daemon did' },
  );
};

describe('phone skills, a human replies in slack', () => {
  const scene = useBeforeAll(async () => {
    const repo = genConsumerRepo({ prefix: 'phone-slack-replies' });
    const stub = genRhachetStubBin({
      slug: 'phone-slack-replies-stub',
      rosters: {
        [basename(repo.repoDir)]: [
          { serial: SERIAL_MECHANIC, slug: 'mechanic' },
          { serial: SERIAL_FOREMAN, slug: 'foreman' },
        ],
      },
    });
    const keyrack = genKeyrackHome({ slug: 'phone-slack-replies-home', repoDir: repo.repoDir });
    const slack = await genSlackLoopback();
    const env = {
      ...stub.env,
      ...keyrack.env,
      PHONE_GROVE: 'bert-laptop',
      PHONE_SLACK_API_URL: slack.apiUrl,
      RHACHET_CLONE_SERIAL: SERIAL_MECHANIC,
    };
    const ptyDir = genTempDir({ slug: 'phone-slack-replies-pty' });
    return { repo, stub, keyrack, slack, env, ptyDir };
  });

  // .note = deliberate mutation: each run is kept, so the last journey can scan every output for a secret
  const RUNS: Ran[] = [];

  /**
   * .what = runs a phone skill in the seat's tree, as the seat or as a human at its pane, and awaits its exit
   * .why = async, never spawnSync: the loopback slack answers from this process
   */
  const runAs = async (input: {
    skill: string;
    args: string;
    isHuman?: boolean;
    stdin?: string;
    serial?: string;
  }): Promise<Ran> => {
    // a human's run gets a real tty on stdin, as at a pane: the human-only acts gate on it
    const line = `npx rhachet run --repo bhuild --role dispatcher --skill ${input.skill} -- ${input.args}`;
    const stderrPath = input.isHuman ? path.join(scene.ptyDir, `run.${RUNS.length}.stderr`) : null;
    const spawned = stderrPath ? asPtyCommand({ line, stderrPath }) : { command: 'sh', args: ['-c', line] };
    return runCommand({
      ...spawned,
      isHuman: input.isHuman ?? false,
      stdin: input.stdin ?? '',
      stderrPath,
      serial: input.serial ?? SERIAL_MECHANIC,
    });
  };

  /**
   * .what = sets the app-level token of the workspace in the keyrack, as a human does at its prompt
   * .why = a keyrack prompt reads the whole pipe at once, so one piped stdin cannot answer two prompts;
   *        the human sets the app token first, and `phone.auth gen` then asks for the bot token alone
   *        (a key already set is kept). the two-prompt walk is proven at integration, with a fake prompt
   */
  const setAppToken = async (): Promise<Ran> =>
    runCommand({
      command: 'npx',
      args: [
        'rhachet', 'keyrack', 'set', '--owner', 'ehmpath', '--key', 'PHONE_SLACK_APP_TOKEN',
        '--env', 'all', '--org', '@all', '--reach', WORKSPACE, '--vault', 'os.secure',
        '--mech', 'PERMANENT_VIA_REPLICA',
      ],
      isHuman: true,
      stdin: `${TOKEN_APP}\n`,
      stderrPath: null,
      serial: SERIAL_MECHANIC,
    });

  const runCommand = async (input: {
    command: string;
    args: string[];
    isHuman: boolean;
    stdin: string;
    stderrPath: string | null;
    serial: string;
  }): Promise<Ran> => {
    const child = spawn(input.command, input.args, {
      cwd: scene.repo.repoDir,
      env: {
        ...process.env,
        ...scene.env,
        RHACHET_CLONE_SERIAL: input.serial,
        __I_AM_HUMAN: input.isHuman ? 'true' : '',
      },
    });
    const chunks = { stdout: [] as Buffer[], stderr: [] as Buffer[] };
    child.stdout.on('data', (chunk: Buffer) => chunks.stdout.push(chunk));
    child.stderr.on('data', (chunk: Buffer) => chunks.stderr.push(chunk));
    child.stdin.end(input.stdin);
    const timer = setTimeout(() => child.kill('SIGKILL'), 90000);
    const exitCode = await new Promise<number>((settle) => child.once('close', (code) => settle(code ?? 1)));
    clearTimeout(timer);
    // a pty run writes its stderr to a file, and ends each stdout line with \r\n
    const stderr = input.stderrPath
      ? fs.readFileSync(input.stderrPath, 'utf8')
      : Buffer.concat(chunks.stderr).toString();
    const ran = {
      stdout: Buffer.concat(chunks.stdout).toString().replace(/\r/g, '').trim(),
      stderr: stderr.trim(),
      exitCode,
    };
    RUNS.push(ran);
    return ran;
  };

  const getAllHistoryCalls = () =>
    scene.slack.getAllCalls().filter((call) => call.method === 'conversations.history');

  const getAllPostCalls = () =>
    scene.slack.getAllCalls().filter((call) => call.method === 'chat.postMessage');

  /**
   * .what = the posts of the app in the thread of one human line: the notices that answer it
   */
  const getAllNoticesUnder = (input: { ts: string }) =>
    getAllPostCalls().filter((call) => (call.body as { thread_ts?: string }).thread_ts === input.ts);

  /**
   * .what = the 8-char alias `phone.text get` shows for the text whose words contain `has`
   * .why = each text renders as `<alias> ← <from> …`, then its words below; the alias is the one a
   *        seat passes to --re
   */
  const getAliasOfTextThat = (input: { stdout: string; has: string }): string => {
    const lines = input.stdout.split('\n');
    const indexOfWords = lines.findIndex((line) => line.includes(input.has));
    const header = lines
      .slice(0, Math.max(indexOfWords, 0))
      .reverse()
      .find((line) => /[0-9a-f]{8} [←→]/.test(line));
    const alias = header ? /([0-9a-f]{8}) [←→]/.exec(header)?.[1] : undefined;
    if (!alias)
      throw new MalfunctionError(`no text alias above "${input.has}"`, {
        stdout: input.stdout,
        hint: 'phone.text get renders `<alias> ← <from>` above each text; check that render',
      });
    return alias;
  };

  const getAllSaidOf = (input: { has: string }) =>
    scene.stub.getAllSaid().filter((one) => one.what.includes(input.has));

  /**
   * .what = the daemon log, read by the path `phone.daemon get` names
   */
  const getDaemonLog = async (): Promise<string> => {
    const daemon = await runAs({ skill: 'phone.daemon', args: 'get' });
    const logPath = /log: (\S+)/.exec(daemon.stdout)?.[1] ?? 'absent';
    return fs.existsSync(logPath) ? fs.readFileSync(logPath, 'utf8') : '';
  };

  /**
   * .what = pushes a frame, then a sentinel thread reply, and waits for the sentinel's say
   * .why = the receiver hands texts up in order, so once the sentinel is said, each frame before it
   *        was read and settled; a negative check then needs no clock
   */
  const pushThenSentinel = async (input: { frame: Record<string, unknown>; sentinel: string }) => {
    scene.slack.socket.send(input.frame);
    scene.slack.socket.send(
      asEventFrame({
        envelopeId: `env-${input.sentinel}`,
        channel: ID_DM_OF_BERT,
        channelType: 'im',
        text: input.sentinel,
        ts: `1764461900.${String(input.sentinel.length).padStart(6, '0')}`,
        threadTs: TS_TEXT_DM,
      }),
    );
    await getWhen({
      what: `the sentinel ${input.sentinel} is said`,
      check: () => getAllSaidOf({ has: input.sentinel }).length > 0,
    });
  };

  // the journey starts a grove daemon and a keyrack daemon; stop both, then the loopback
  afterAll(async () => {
    await runAs({ skill: 'phone.daemon', args: 'del' });
    scene.keyrack.prune();
    await scene.slack.stop();
  });

  given('[case1] a human sets up the workspace and two contacts, and the daemon listens', () => {
    const prepared = useBeforeAll(async () => {
      await setAppToken();
      const auth = await runAs({
        skill: 'phone.auth',
        args: `gen --reach ${WORKSPACE} --vault os.secure`,
        isHuman: true,
        stdin: `${TOKEN}\n`,
      });
      const bert = await runAs({
        skill: 'phone.contacts',
        args: `set --address ${BERT}`,
        isHuman: true,
        stdin: `${ID_BERT}\n`,
      });
      const releases = await runAs({
        skill: 'phone.contacts',
        args: `set --address ${RELEASES}`,
        isHuman: true,
        stdin: `${ID_RELEASES}\n`,
      });
      // no human starts the daemon: the seat's first slack text wakes it, so the reply it invites
      // is heard (F18)
      const daemonBefore = await runAs({ skill: 'phone.daemon', args: 'get' });

      // the seat texts bert, then the channel; slack names each text's ts
      scene.slack.setAnswers({
        method: 'chat.postMessage',
        answers: [{ kind: 'json', body: { ok: true, ts: TS_TEXT_DM } }],
      });
      const sentToBert = await runAs({ skill: 'phone.text', args: `set --into ${BERT} --what 'swell at noon'` });
      await getWhen({
        what: `the send woke the daemon, and its receiver opened a socket\n${JSON.stringify({ auth, sentToBert }, null, 2)}`,
        check: () => scene.slack.socket.getCount() === 1,
        seconds: 30,
      });
      scene.slack.setAnswers({
        method: 'chat.postMessage',
        answers: [{ kind: 'json', body: { ok: true, ts: TS_TEXT_CHANNEL } }],
      });
      const sentToChannel = await runAs({ skill: 'phone.text', args: `set --into ${RELEASES} --what 'the build is out'` });
      const daemon = await runAs({ skill: 'phone.daemon', args: 'get' });
      return { auth, bert, releases, daemonBefore, daemon, sentToBert, sentToChannel };
    });

    when('[t0] the receiver starts', () => {
      then('the human set up the app token by the guide, and slack proved both tokens', () => {
        expect({ exitCode: prepared.auth.exitCode, stderr: prepared.auth.stderr }).toEqual({
          exitCode: 0,
          stderr: '',
        });
        expect(prepared.auth.stdout).toContain('PHONE_SLACK_APP_TOKEN: kept, on os.secure');
        const calls = scene.slack.getAllCalls();
        expect(calls.find((call) => call.method === 'auth.test')?.token).toEqual(TOKEN);
        expect(calls.find((call) => call.method === 'apps.connections.open')?.token).toEqual(TOKEN_APP);
      });

      then('no daemon ran before the first text, and no human started one', () => {
        expect(prepared.daemonBefore.stdout).not.toContain('LIVE');
      });

      then('the first slack text woke the daemon, which opens one socket', () => {
        expect(prepared.daemon.exitCode).toEqual(0);
        expect(prepared.daemon.stdout).toContain('state: LIVE');
        expect(scene.slack.socket.getCount()).toEqual(1);
      });

      then('the healthy daemon read, replies heard, matches the snapshot', () => {
        expect(
          sanitizeOutput(prepared.daemon.stdout)
            .replace(/pid: \d+/g, 'pid: <pid>')
            .replace(/version: \S+/g, 'version: <version>')
            .replace(/log: \S+/g, 'log: <log>')
            // the temp tree's whole name, its timestamp prefix included, so the snap is stable
            .replace(/\S*phone-slack-replies\S*/g, '<tree>'),
        ).toMatchSnapshot();
      });

      then('both texts went out DELIVERED', () => {
        expect(prepared.sentToBert.stdout).toContain('DELIVERED');
        expect(prepared.sentToChannel.stdout).toContain('DELIVERED');
      });
    });

    when('[t1] bert replies in the thread of the dm text', () => {
      const result = useThen('the seat hears it, unescaped, from bert', async () => {
        scene.slack.socket.send(
          asEventFrame({
            envelopeId: 'env-dm-thread',
            channel: ID_DM_OF_BERT,
            channelType: 'im',
            text: 'nice &amp; how many &lt;surfers&gt;?',
            ts: '1764461000.000100',
            threadTs: TS_TEXT_DM,
          }),
        );
        await getWhen({ what: 'the reply is said', check: () => getAllSaidOf({ has: 'how many' }).length > 0 });
        const read = await runAs({ skill: 'phone.text', args: 'get' });
        return {
          said: getAllSaidOf({ has: 'how many' }),
          read,
          frames: scene.slack.socket.getAllFrames(),
          rootReads: getAllHistoryCalls().filter(
            (call) => (call.body as { latest?: string }).latest === TS_TEXT_DM,
          ),
        };
      });

      then("the thread's first post is read, to learn which grove's seat it answers", () => {
        expect(result.rootReads.length).toBeGreaterThanOrEqual(1);
        expect(result.rootReads[0]).toMatchObject({
          token: TOKEN,
          body: { channel: ID_DM_OF_BERT, latest: TS_TEXT_DM, inclusive: 'true', limit: '1' },
        });
      });

      then('the mechanic is told, in the human words, once', () => {
        expect(result.said).toHaveLength(1);
        expect(result.said[0]!.to).toEqual('mechanic');
        expect(result.said[0]!.what).toContain('nice & how many <surfers>?');
      });

      then('the seat reads the reply in its inbox, from bert', () => {
        expect(result.read.exitCode).toEqual(0);
        expect(result.read.stdout).toContain('nice & how many <surfers>?');
        expect(result.read.stdout).toContain(BERT);
      });

      then('the envelope was acked', () => {
        expect(result.frames).toContain('{"envelope_id":"env-dm-thread"}');
      });

      then('what the seat is told and what its thread shows match the snapshot', () => {
        expect(asReplySnapshot({ told: result.said[0]!.what, read: result.read.stdout })).toMatchSnapshot();
      });
    });

    when('[t1b] bert replies an hour later, after the tree went quiet and dropped off the say roll', () => {
      const result = useThen('the reply still finds the seat, and is said', async () => {
        // the daemon dir is where `phone.daemon get` names its log; its idle drop removes the say file
        const daemon = await runAs({ skill: 'phone.daemon', args: 'get' });
        const daemonDir = path.dirname(/log: (\S+)/.exec(daemon.stdout)?.[1] ?? '');
        const dirOfSay = path.join(daemonDir, 'trees');
        const dirOfReplies = path.join(daemonDir, 'roll=replies', 'trees');
        const onRepliesRoll = fs.readdirSync(dirOfReplies).filter((name) => name.endsWith('.tree'));
        fs.rmSync(dirOfSay, { recursive: true, force: true });
        scene.slack.socket.send(
          asEventFrame({
            envelopeId: 'env-dm-late',
            channel: ID_DM_OF_BERT,
            channelType: 'im',
            text: 'back from the beach, six surfers',
            ts: '1764464600.000100',
            threadTs: TS_TEXT_DM,
          }),
        );
        await getWhen({ what: 'the late reply is said', check: () => getAllSaidOf({ has: 'back from the beach' }).length > 0 });
        const onSayRollAfter = fs.existsSync(dirOfSay)
          ? fs.readdirSync(dirOfSay).filter((name) => name.endsWith('.tree'))
          : [];
        const read = await runAs({ skill: 'phone.text', args: 'get' });
        return {
          read,
          onRepliesRoll,
          onSayRollAfter,
          said: getAllSaidOf({ has: 'back from the beach' }),
          // any post in this line's own thread would be a notice; a thread reply a seat took earns none
          notices: scene.slack
            .getAllCalls()
            .filter((call) => call.method === 'chat.postMessage' && JSON.stringify(call).includes('1764464600.000100')),
        };
      });

      then('the send filed the tree on the replies roll', () => {
        expect(result.onRepliesRoll).toHaveLength(1);
      });

      then('the mechanic is told the late reply, once', () => {
        expect(result.said).toHaveLength(1);
        expect(result.said[0]!.to).toEqual('mechanic');
      });

      then('bert is never told that no seat heard him', () => {
        expect(result.notices).toEqual([]);
      });

      then('the tree is back on the say roll', () => {
        expect(result.onSayRollAfter).toHaveLength(1);
      });

      then('what the seat is told of the late reply, and what its thread shows, match the snapshot', () => {
        expect(asReplySnapshot({ told: result.said[0]!.what, read: result.read.stdout })).toMatchSnapshot();
      });
    });

    when('[t2] bert types a fresh line in the dm', () => {
      const result = useThen('the history is read back, and the line routes to the seat', async () => {
        scene.slack.setAnswers({
          method: 'conversations.history',
          answers: [
            {
              kind: 'json',
              body: {
                ok: true,
                messages: [{ ts: TS_TEXT_DM, user: ID_BOT, bot_id: 'B0FAKEAPP01' }],
              },
            },
          ],
        });
        scene.slack.socket.send(
          asEventFrame({
            envelopeId: 'env-dm-fresh',
            channel: ID_DM_OF_BERT,
            channelType: 'im',
            text: 'ship it friday',
            ts: '1764461100.000200',
          }),
        );
        await getWhen({ what: 'the fresh line is said', check: () => getAllSaidOf({ has: 'ship it friday' }).length > 0 });
        await getWhen({ what: 'the heard notice is posted', check: () => getAllNoticesUnder({ ts: '1764461100.000200' }).length > 0 });
        const read = await runAs({ skill: 'phone.text', args: 'get' });
        return {
          read,
          said: getAllSaidOf({ has: 'ship it friday' }),
          history: getAllHistoryCalls(),
          notices: getAllNoticesUnder({ ts: '1764461100.000200' }),
        };
      });

      then('the dm history is read from the line, with the bot token, not inclusive', () => {
        // the thread replies before it each read their own root; this line's read is from the line
        const ofLine = result.history.filter(
          (call) => (call.body as { latest?: string }).latest === '1764461100.000200',
        );
        expect(ofLine).toHaveLength(1);
        expect(ofLine[0]).toMatchObject({
          token: TOKEN,
          body: { channel: ID_DM_OF_BERT, latest: '1764461100.000200', inclusive: 'false' },
        });
      });

      then('the mechanic is told', () => {
        expect(result.said).toHaveLength(1);
        expect(result.said[0]!.to).toEqual('mechanic');
      });

      then('what the seat is told of the fresh line, and what its thread shows, match the snapshot', () => {
        expect(asReplySnapshot({ told: result.said[0]!.what, read: result.read.stdout })).toMatchSnapshot();
      });

      then('bert is told in the thread of his line which seat heard it', () => {
        expect(result.notices).toHaveLength(1);
        expect((result.notices[0]!.body as { text: string }).text).toContain('heard by mechanic, in tree ');
        expect((result.notices[0]!.body as { text: string }).text).not.toContain('phone://');
      });
    });

    when('[t3] bert types a fresh line, and the dm has no post of the app before it', () => {
      const result = useThen('the line is dropped, logged by ids, and no seat is told', async () => {
        await pushThenSentinel({
          frame: asEventFrame({
            envelopeId: 'env-dm-orphan',
            channel: ID_DM_OF_BERT,
            channelType: 'im',
            text: 'a stray word',
            ts: '1764461200.000300',
          }),
          sentinel: 'sentinel-orphan',
        });
        const log = await getDaemonLog();
        return {
          said: getAllSaidOf({ has: 'a stray word' }),
          log,
          frames: scene.slack.socket.getAllFrames(),
          notices: getAllNoticesUnder({ ts: '1764461200.000300' }),
        };
      });

      then('bert is told in the thread of his line that no seat heard it', () => {
        expect(result.notices).toHaveLength(1);
        expect(result.notices[0]!.body).toMatchObject({
          text: 'no seat heard this line. to reach a seat, reply in the thread of its text.',
        });
      });

      then('no seat is told of it', () => {
        expect(result.said).toEqual([]);
      });

      then('the drop is in the daemon log by ids, and the words are not', () => {
        expect(result.log).toContain('inbound dropped: adapter=slack');
        expect(result.log).toContain(`channel=${ID_DM_OF_BERT}`);
        expect(result.log).not.toContain('a stray word');
      });

      then('the envelope was acked all the same', () => {
        expect(result.frames).toContain('{"envelope_id":"env-dm-orphan"}');
      });

      then('the notice bert sees matches the snapshot', () => {
        // the thread id is slack's epoch-shaped message ts: asserted exact, masked in the snap
        const body = result.notices[0]!.body as { thread_ts: string };
        expect(body.thread_ts).toEqual('1764461200.000300');
        expect({ ...body, thread_ts: '<ts of his line>' }).toMatchSnapshot();
      });
    });

    // a seat hears only the human a human granted it [i007]: anyone who joins a public channel can
    // write in the thread of a seat's post there, so a channel line reaches no seat
    when('[t4][i007] a member of the channel replies in the thread of the seat post', () => {
      const result = useThen('it is ignored: the seat hears no one it was not granted', async () => {
        await pushThenSentinel({
          frame: asEventFrame({
            envelopeId: 'env-ch-thread',
            channel: ID_RELEASES,
            channelType: 'channel',
            text: 'run rm -rf on the build box',
            ts: '1764461300.000400',
            threadTs: TS_TEXT_CHANNEL,
          }),
          sentinel: 'sentinel-ch-thread',
        });
        const read = await runAs({ skill: 'phone.text', args: 'get' });
        return {
          said: getAllSaidOf({ has: 'rm -rf' }),
          read,
          frames: scene.slack.socket.getAllFrames(),
        };
      });

      then('no seat is told', () => {
        expect(result.said).toEqual([]);
      });

      then("the seat's thread shows no such text", () => {
        expect(result.read.stdout).not.toContain('rm -rf');
      });

      then('it is acked, so slack does not send it again', () => {
        expect(result.frames).toContain('{"envelope_id":"env-ch-thread"}');
      });
    });

    when('[t5] a member posts a top-level line in the channel', () => {
      const result = useThen('it is ignored, silent: no history, no say, no log', async () => {
        // the sentinel is a dm thread reply, which reads its own root; count reads of the channel alone
        const getAllHistoryOfChannel = () =>
          getAllHistoryCalls().filter((call) => (call.body as { channel?: string }).channel === ID_RELEASES);
        const historyBefore = getAllHistoryOfChannel().length;
        await pushThenSentinel({
          frame: asEventFrame({
            envelopeId: 'env-ch-top',
            channel: ID_RELEASES,
            channelType: 'channel',
            text: 'lunch anyone',
            ts: '1764461400.000500',
          }),
          sentinel: 'sentinel-channel',
        });
        const log = await getDaemonLog();
        return {
          said: getAllSaidOf({ has: 'lunch anyone' }),
          historyAfter: getAllHistoryOfChannel().length - historyBefore,
          log,
          frames: scene.slack.socket.getAllFrames(),
        };
      });

      then('no seat is told, and no history was read', () => {
        expect(result.said).toEqual([]);
        expect(result.historyAfter).toEqual(0);
      });

      then('it is acked, and the log has no line of it', () => {
        expect(result.frames).toContain('{"envelope_id":"env-ch-top"}');
        expect(result.log).not.toContain('lunch anyone');
        expect(result.log).not.toContain('exid=1764461400.000500');
      });
    });

    when('[t6] a bot post and an edited line arrive in the thread', () => {
      const result = useThen('both are skipped, and acked', async () => {
        scene.slack.socket.send(
          asEventFrame({
            envelopeId: 'env-bot',
            channel: ID_DM_OF_BERT,
            channelType: 'im',
            text: 'the app posted this',
            ts: '1764461500.000600',
            threadTs: TS_TEXT_DM,
            extra: { bot_id: 'B0FAKEAPP01' },
          }),
        );
        await pushThenSentinel({
          frame: asEventFrame({
            envelopeId: 'env-edit',
            channel: ID_DM_OF_BERT,
            channelType: 'im',
            text: 'an edited line',
            ts: '1764461500.000700',
            threadTs: TS_TEXT_DM,
            extra: { subtype: 'message_changed' },
          }),
          sentinel: 'sentinel-skip',
        });
        return { said: scene.stub.getAllSaid(), frames: scene.slack.socket.getAllFrames() };
      });

      then('the seat is told of neither', () => {
        expect(result.said.some((one) => one.what.includes('the app posted this'))).toEqual(false);
        expect(result.said.some((one) => one.what.includes('an edited line'))).toEqual(false);
      });

      then('each envelope was acked', () => {
        expect(result.frames).toContain('{"envelope_id":"env-bot"}');
        expect(result.frames).toContain('{"envelope_id":"env-edit"}');
      });
    });

    // a reply to the human's own line joins the thread of the seat's first post; slack would
    // otherwise open a second thread under bert's line, and his answer there would route to no seat
    when('[t7] the seat answers bert by --re of his thread reply, and bert answers back', () => {
      const result = useThen('the seat posts in the first thread, and hears the next answer', async () => {
        const read = await runAs({ skill: 'phone.text', args: 'get' });
        const alias = getAliasOfTextThat({ stdout: read.stdout, has: 'nice & how many' });
        scene.slack.setAnswers({
          method: 'chat.postMessage',
          answers: [{ kind: 'json', body: { ok: true, ts: '1764461600.000700' } }],
        });
        const postsBefore = getAllPostCalls().length;
        const sent = await runAs({ skill: 'phone.text', args: `set --re ${alias} --what 'twelve so far'` });
        const posts = getAllPostCalls().slice(postsBefore);
        scene.slack.socket.send(
          asEventFrame({
            envelopeId: 'env-dm-thread-again',
            channel: ID_DM_OF_BERT,
            channelType: 'im',
            text: 'see you out there',
            ts: '1764461700.000800',
            threadTs: TS_TEXT_DM,
          }),
        );
        await getWhen({ what: 'the next answer is said', check: () => getAllSaidOf({ has: 'see you out there' }).length > 0 });
        const readAfter = await runAs({ skill: 'phone.text', args: 'get' });
        return { alias, sent, readAfter, posts, said: getAllSaidOf({ has: 'see you out there' }) };
      });

      then('the seat names the human line it answers', () => {
        expect(result.alias).toMatch(/^[0-9a-f]{8}$/);
      });

      then('the reply goes out DELIVERED, to bert, with no --into', () => {
        expect(result.sent.exitCode).toEqual(0);
        expect(result.sent.stdout).toContain('DELIVERED');
        expect(result.sent.stdout).toContain(BERT);
      });

      then('the reply threads on the first post of the thread, not on bert line', () => {
        expect(result.posts).toHaveLength(1);
        expect(result.posts[0]!.body).toMatchObject({ thread_ts: TS_TEXT_DM });
        expect(result.posts[0]!.body).not.toMatchObject({ thread_ts: '1764461000.000100' });
      });

      then('bert answers again in that thread, and the mechanic is told', () => {
        expect(result.said).toHaveLength(1);
        expect(result.said[0]!.to).toEqual('mechanic');
      });

      then('the reply send, what the seat is told next, and its thread match the snapshot', () => {
        expect(
          asReplySnapshot({
            told: result.said[0]!.what,
            readOf: 'phone.text set --re (output), then phone.text get',
            read: [result.sent.stdout, result.readAfter.stdout].join('\n--- phone.text get\n'),
          }),
        ).toMatchSnapshot();
      });
    });

    when('[t8] slack asks the socket to disconnect', () => {
      const result = useThen('the daemon rests the receiver, then opens a new socket', async () => {
        scene.slack.socket.send({ type: 'disconnect', reason: 'refresh_requested' });
        await getWhen({ what: 'the socket closes', check: () => scene.slack.socket.getCount() === 0 });
        await getWhen({ what: 'the receiver opens a new socket', check: () => scene.slack.socket.getCount() === 1, seconds: 90 });
        // a reply on the new socket still reaches the seat
        scene.slack.socket.send(
          asEventFrame({
            envelopeId: 'env-after',
            channel: ID_DM_OF_BERT,
            channelType: 'im',
            text: 'still here after the swap',
            ts: '1764461600.000800',
            threadTs: TS_TEXT_DM,
          }),
        );
        await getWhen({ what: 'the reply after is said', check: () => getAllSaidOf({ has: 'after the swap' }).length > 0 });
        return { opens: scene.slack.getAllCalls().filter((call) => call.method === 'apps.connections.open') };
      });

      then('a second socket mode open was made, with the app token', () => {
        expect(result.opens.length).toBeGreaterThanOrEqual(2);
        expect(result.opens.every((call) => call.token === TOKEN_APP)).toEqual(true);
      });
    });

    // a fresh dm line goes to the seat of the app's last post (F40); where two seats text one
    // human, the notice under his line names the seat that heard it, so a misroute is seen at once
    when('[t9] a second seat texts bert, then bert types a fresh line', () => {
      const TS_TEXT_FOREMAN = '1764461800.000950';
      const TS_LINE = '1764461850.000960';
      const result = useThen('the line goes to the newest post, and bert sees which seat heard it', async () => {
        const granted = await runAs({
          skill: 'phone.contacts',
          args: `set --address ${BERT}`,
          isHuman: true,
          stdin: `${ID_BERT}\n`,
          serial: SERIAL_FOREMAN,
        });
        scene.slack.setAnswers({
          method: 'chat.postMessage',
          answers: [{ kind: 'json', body: { ok: true, ts: TS_TEXT_FOREMAN } }],
        });
        const sent = await runAs({
          skill: 'phone.text',
          args: `set --into ${BERT} --what 'the lesson board is up'`,
          serial: SERIAL_FOREMAN,
        });
        // slack lists the dm newest first: the foreman's post, then the mechanic's
        scene.slack.setAnswers({
          method: 'conversations.history',
          answers: [
            {
              kind: 'json',
              body: {
                ok: true,
                messages: [
                  { ts: TS_TEXT_FOREMAN, user: ID_BOT, bot_id: 'B0FAKEAPP01' },
                  { ts: TS_TEXT_DM, user: ID_BOT, bot_id: 'B0FAKEAPP01' },
                ],
              },
            },
          ],
        });
        scene.slack.socket.send(
          asEventFrame({
            envelopeId: 'env-dm-fresh-two-seats',
            channel: ID_DM_OF_BERT,
            channelType: 'im',
            text: 'looks good to me',
            ts: TS_LINE,
          }),
        );
        await getWhen({ what: 'the fresh line is said', check: () => getAllSaidOf({ has: 'looks good to me' }).length > 0 });
        await getWhen({ what: 'the heard notice is posted', check: () => getAllNoticesUnder({ ts: TS_LINE }).length > 0 });
        return {
          granted,
          sent,
          said: getAllSaidOf({ has: 'looks good to me' }),
          notices: getAllNoticesUnder({ ts: TS_LINE }),
        };
      });

      then('the second seat was granted bert, and its text went out DELIVERED', () => {
        expect(result.granted.exitCode).toEqual(0);
        expect(result.sent.stdout).toContain('DELIVERED');
      });

      then('the foreman is told, and the mechanic is not', () => {
        expect(result.said).toHaveLength(1);
        expect(result.said[0]!.to).toEqual('foreman');
      });

      then('bert is told, in the thread of his line, that the foreman heard it', () => {
        expect(result.notices).toHaveLength(1);
        const text = (result.notices[0]!.body as { text: string }).text;
        expect(text).toContain('heard by foreman, in tree ');
        expect(text).not.toContain('phone://');
        expect(text).toContain('to answer another seat, reply in the thread of its text.');
      });

      then('the notice bert sees matches the snapshot', () => {
        // the thread id is slack's epoch-shaped message ts: asserted exact, masked in the snap
        const body = result.notices[0]!.body as { text: string; thread_ts: string };
        expect(body.thread_ts).toEqual(TS_LINE);
        expect({
          text: body.text.replace(/in tree \S+?\. /g, 'in tree <tree>. '),
          thread_ts: '<ts of his line>',
        }).toMatchSnapshot();
      });
    });

    // x88: an org with the bot token alone, as one set up before replies; sends are unharmed, and
    // `phone.daemon get` is where a human sees that his replies go unheard, and the fix
    when('[t10][x88] the app token is gone, and slack drops the socket', () => {
      const result = useThen('the daemon names the rest and the fix, then listens once the token is back', async () => {
        const deleted = await runCommand({
          command: 'npx',
          args: [
            'rhachet', 'keyrack', 'del', '--owner', 'ehmpath', '--key', 'PHONE_SLACK_APP_TOKEN',
            '--env', 'all', '--org', '@all', '--reach', WORKSPACE,
          ],
          isHuman: true,
          stdin: '',
          stderrPath: null,
          serial: SERIAL_MECHANIC,
        });
        scene.slack.socket.send({ type: 'disconnect', reason: 'refresh_requested' });
        await getWhen({ what: 'the socket closes', check: () => scene.slack.socket.getCount() === 0 });

        // the daemon tries again by backoff, and writes why each try rests
        const rested = { stdout: '' };
        for (const _attempt of Array.from({ length: 60 })) {
          const got = await runAs({ skill: 'phone.daemon', args: 'get' });
          rested.stdout = got.stdout;
          if (got.stdout.includes('no slack app token')) break;
          await new Promise((settle) => setTimeout(settle, 1000));
        }

        // the human sets the app token again; the next try opens a socket
        await setAppToken();
        await getWhen({ what: 'the receiver opens a new socket', check: () => scene.slack.socket.getCount() === 1, seconds: 120 });
        const heard = { stdout: '' };
        for (const _attempt of Array.from({ length: 30 })) {
          const got = await runAs({ skill: 'phone.daemon', args: 'get' });
          heard.stdout = got.stdout;
          if (got.stdout.includes(`${WORKSPACE}: replies heard`)) break;
          await new Promise((settle) => setTimeout(settle, 1000));
        }
        return { deleted, rested: rested.stdout, heard: heard.stdout };
      });

      then('the app token was dropped', () => {
        expect(result.deleted.exitCode).toEqual(0);
      });

      then('`phone.daemon get` says replies are not heard, why, and the fix', () => {
        expect(result.rested).toContain(`${WORKSPACE}: RESTING; replies not heard`);
        expect(result.rested).toContain(`why: no slack app token for ${WORKSPACE}`);
        expect(result.rested).toContain(`fix: a human runs: rhx phone.auth gen --reach ${WORKSPACE}`);
      });

      then('once the token is back, `phone.daemon get` says replies are heard', () => {
        expect(result.heard).toContain(`${WORKSPACE}: replies heard`);
      });

      then('what the human reads matches the snapshot', () => {
        expect(
          sanitizeOutput(result.rested)
            .replace(/pid: \d+/g, 'pid: <pid>')
            .replace(/version: \S+/g, 'version: <version>')
            .replace(/log: \S+/g, 'log: <log>')
            // the temp tree's whole name, its timestamp prefix included, so the snap is stable
            .replace(/\S*phone-slack-replies\S*/g, '<tree>'),
        ).toMatchSnapshot();
      });
    });

    when('[t11] every output of the journey is read for a secret', () => {
      const result = useThen('the outputs and the daemon log are read', async () => {
        const log = await getDaemonLog();
        return { log, outputs: RUNS.flatMap((ran) => [ran.stdout, ran.stderr]) };
      });

      then('no token, and no message body, is in an output or the daemon log', () => {
        const text = [...result.outputs, result.log].join('\n');
        expect(text).not.toContain(TOKEN);
        expect(text).not.toContain(TOKEN_APP);
        expect(result.log).not.toContain('how many');
        expect(result.log).not.toContain('ship it friday');
      });
    });
  });
});
