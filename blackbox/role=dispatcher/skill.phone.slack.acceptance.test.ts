import { spawn } from 'child_process';
import fs from 'fs';
import { createServer } from 'http';
import type { AddressInfo } from 'net';
import os from 'os';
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
 * .what = acceptance journeys of a seat that texts a human on slack, run as a consumer runs them
 * .why = proves the wish end to end through the built package: a human sets up the workspace and
 *        each contact, a seat sends and replies, each send settles DELIVERED, FAULTED, or REFUSED
 *        with its reason, and no secret reaches a file, a log, or an output
 *
 * .note = three stand-ins, each at a seam the phone already declares:
 *         - a stub rhachet (PHONE_RHACHET_BIN) lists the seat's clone, as in the clone suite
 *         - a loopback slack (PHONE_SLACK_API_URL), the only host besides slack.com it admits
 *         - a real keyrack under a temp HOME, which has only the fake keys these journeys set
 *         the live slack leg is `sdkSlack.live.integration`, red with its command until a human
 *         provisions the keys; `sdkSlack.integration` is the loopback fault suite, not the live leg
 */
jest.setTimeout(600_000);

const SERIAL_MECHANIC = '20fa7ac9-4dfc-4cbc-be9f-7685b5672a14';
const SERIAL_FOREMAN = '5b1c0d3e-7a42-4f68-9e15-2c8a6f0b9d47';
const WORKSPACE = 'phone://slack=sandpine';
const BERT = `${WORKSPACE}/member=bert`;
const KAI = `${WORKSPACE}/member=kai`;
const RELEASES = `${WORKSPACE}/channel=releases`;
const MINA = `${WORKSPACE}/member=mina`;
const DRIFT = `${WORKSPACE}/member=driftwood`;
const REEF = `${WORKSPACE}/member=reef`;
const CORAL = `${WORKSPACE}/member=coral`;
const TIDEPOOL = 'phone://slack=tidepool';
const DRIFTWOOD = 'phone://slack=driftwood';
const WORKSPACE_MINA = 'phone://slack=mina';

// a body of a slack token's shape, for the journey that proves such a body is refused; built from
// parts, so no key shape sits in source for the secrets gate to halt on
const KEY_SHAPED_SLACK = ['xox', 'b-', '1234567890-abcdefghijkl'].join('');

// plain stand-ins, never live values: no code here checks a token's shape
const TOKEN ='fake-slack-bot-token-acceptance';
// the token of the tidepool workspace: the loopback answers auth.test for it with team tidepool
// the app-level token of the socket mode leg; every gen asks for it after the bot token
const TOKEN_APP = 'xapp-fake-0000000000-acceptance';
const TOKEN_TIDEPOOL ='fake-slack-bot-token-tidepool';
const TOKEN_ROTATED = 'fake-slack-bot-token-rotated';
const ID_BERT = 'U0FAKEBERT1';
// the id bert is given when his first one proves stale
const ID_BERT_NEW = 'U0FAKEBERT2';
const ID_RELEASES ='C0FAKERELS1';
const ID_MINA = 'U0FAKEMINA1';
const ID_DRIFT = 'U0FAKEDRFT1';
const ID_REEF = 'U0FAKEREEF1';

interface Ran {
  label: string;
  stdout: string;
  stderr: string;
  exitCode: number;
}

/**
 * .what = the four-line node notice the temp consumer repo's typeless rhachet.use.ts prints in each child
 * .why = a fixture artifact of genConsumerRepo, not phone output; a real repo declares its module type
 */
const FIXTURE_NODE_NOTICE = /\(node:\d+\) \[MODULE_TYPELESS_PACKAGE_JSON\][^\n]*(\n[^\n]*){3}\n?/g;

/**
 * .what = the streams of a set of steps, as one snapshot body
 */
const asStepsSnapshot = (input: { steps: Ran[] }): string =>
  asMasked({
    text: input.steps
      .reduce<string[]>(
        (bodies, step) => [
          ...bodies,
          `$ ${step.label} (exit ${step.exitCode})\n${sanitizeOutput([step.stdout, step.stderr].filter(Boolean).join('\n'))}`,
        ],
        [],
      )
      .join('\n---\n'),
  });

/**
 * .what = the streams of a set of steps, each step's stdout and stderr apart, as one snapshot body
 * .why = a merge of the two hides the order within each stream; apart, a reader sees what a human
 *        sees on each, and in what order
 */
const asStreamsSnapshot = (input: { steps: Ran[] }): string =>
  asMasked({
    text: input.steps
      .reduce<string[]>(
        (bodies, step) => [
          ...bodies,
          [
            `$ ${step.label} (exit ${step.exitCode})`,
            '--- stdout',
            sanitizeOutput(step.stdout).trimEnd(),
            '--- stderr',
            sanitizeOutput(step.stderr).trimEnd(),
          ].join('\n'),
        ],
        [],
      )
      .join('\n\n=====\n\n'),
  });

/**
 * .what = masks the values that differ run to run
 */
const asMasked = (input: { text: string }): string =>
  // each text alias by an ordinal of first sight, so a wrong `re` shows as a diff
  asMaskedOfTextAliases({
    output: input.text
      .replace(FIXTURE_NODE_NOTICE, '')
      .replace(/tree=[^/\s]+\//g, 'tree=<tree>/')
      // a temp path of the run, with the path of the worktree before it and a timestamp within it
      .replace(/\/[^\s"\\]*\.temp\/genTempDir\.symlink\/[^\s"\\]*/g, '<temp path>')
      .replace(/may go in \d+ s/g, 'may go in <n> s')
      // keyrack's hidden prompt shows one star per char typed; the count is the fake's length, not phone output
      .replace(/(enter secret for \w+: )\*+/g, '$1<stars>'),
  });

describe('phone skills, to a human on slack', () => {
  const RUNS: Ran[] = [];

  const scene = useBeforeAll(async () => {
    const repo = genConsumerRepo({ prefix: 'phone-slack' });
    const stub = genRhachetStubBin({
      slug: 'phone-slack-stub',
      rosters: {
        [basename(repo.repoDir)]: [
          { serial: SERIAL_MECHANIC, slug: 'mechanic' },
          { serial: SERIAL_FOREMAN, slug: 'foreman' },
        ],
      },
    });
    const keyrack = genKeyrackHome({ slug: 'phone-slack-home', repoDir: repo.repoDir });
    const slack = await genSlackLoopback({ teamOfToken: { [TOKEN_TIDEPOOL]: 'tidepool' } });
    const env = {
      ...stub.env,
      ...keyrack.env,
      PHONE_GROVE: 'bert-laptop',
      PHONE_SLACK_API_URL: slack.apiUrl,
      RHACHET_CLONE_SERIAL: SERIAL_MECHANIC,
    };
    const ptyDir = genTempDir({ slug: 'phone-slack-pty' });
    return { repo, stub, keyrack, slack, env, ptyDir };
  });

  /**
   * .what = runs one command in the seat's tree, and awaits its exit
   * .why = async, never spawnSync: the loopback slack answers from this process, so a sync spawn
   *        would block the very event loop the child's post waits on
   */
  const runIn = async (input: {
    label: string;
    command: string;
    args: string[];
    env: Record<string, string>;
    stdin?: string;
    stderrPath?: string;
  }): Promise<Ran> => {
    const child = spawn(input.command, input.args, {
      cwd: scene.repo.repoDir,
      env: { ...process.env, ...scene.env, ...input.env },
    });
    const chunks = { stdout: [] as Buffer[], stderr: [] as Buffer[] };
    child.stdout.on('data', (chunk: Buffer) => chunks.stdout.push(chunk));
    child.stderr.on('data', (chunk: Buffer) => chunks.stderr.push(chunk));
    child.stdin.end(input.stdin ?? '');
    const timer = setTimeout(() => child.kill('SIGKILL'), 90000);
    const exitCode = await new Promise<number>((done) => child.once('close', (code) => done(code ?? 1)));
    clearTimeout(timer);
    // a pty run writes its stderr to a file, and ends each stdout line with \r\n
    const stderr = input.stderrPath
      ? fs.readFileSync(input.stderrPath, 'utf8')
      : Buffer.concat(chunks.stderr).toString();
    const result = {
      label: input.label,
      stdout: Buffer.concat(chunks.stdout).toString().replace(/\r/g, '').trim(),
      stderr: stderr.trim(),
      exitCode,
    };
    RUNS.push(result);
    return result;
  };

  /**
   * .what = runs a phone skill in the seat's tree, as the seat, or as a human at its pane
   * .why = a human's run gets a real tty on stdin, as at a pane: the human-only acts gate on the
   *        tty alone, never on an env flag. `__I_AM_HUMAN` still marks the caller a human for the
   *        meter reads; `isTty: false` plays a clone that sets that flag with no tty
   */
  const runAs = (input: {
    skill: string;
    args: string;
    isHuman?: boolean;
    isTty?: boolean;
    stdin?: string;
    env?: Record<string, string>;
  }) => {
    const line = `npx rhachet run --repo bhuild --role dispatcher --skill ${input.skill} -- ${input.args}`;
    const isTty = input.isTty ?? input.isHuman === true;
    const stderrPath = isTty ? path.join(scene.ptyDir, `run.${RUNS.length}.stderr`) : undefined;
    const spawned = stderrPath ? asPtyCommand({ line, stderrPath }) : { command: 'sh', args: ['-c', line] };
    return runIn({
      label: `${input.skill} ${input.args}`,
      ...spawned,
      env: { __I_AM_HUMAN: input.isHuman ? 'true' : '', ...input.env },
      stdin: input.stdin,
      stderrPath,
    });
  };

  /**
   * .what = sets the app-level token of a workspace in the keyrack, as a human does at its prompt
   * .why = a keyrack prompt reads the whole pipe at once, so one piped stdin cannot answer two prompts;
   *        the human sets the app token first, and `phone.auth gen` then asks for the bot token alone
   *        (a key already set is kept). the two-prompt walk is proven at integration, with a fake prompt
   */
  const setAppToken = (input: { reach: string }) =>
    runIn({
      label: `keyrack set PHONE_SLACK_APP_TOKEN at ${input.reach}`,
      command: 'npx',
      args: [
        'rhachet',
        'keyrack',
        'set',
        '--owner',
        'ehmpath',
        '--key',
        'PHONE_SLACK_APP_TOKEN',
        '--env',
        'all',
        '--org',
        '@all',
        '--reach',
        input.reach,
        '--vault',
        'os.secure',
        '--mech',
        'PERMANENT_VIA_REPLICA',
      ],
      env: { __I_AM_HUMAN: 'true' },
      stdin: `${TOKEN_APP}\n`,
    });

  /**
   * .what = runs the dispatcher's onStop phone hook in the seat's tree, as the role's hook declares it
   */
  const runStop = () =>
    runIn({
      label: 'onStop hook',
      command: 'node',
      args: ['-e', "import('rhachet-roles-bhuild/cli').then(m => m.cli.phoneNotifications())", '--', 'get', '--when', 'hook.onStop'],
      env: {},
    });

  /**
   * .what = the posts the loopback slack took, with the body slack would show
   */
  const getAllPosts = () =>
    scene.slack
      .getAllCalls()
      .filter((call) => call.method === 'chat.postMessage')
      .reduce<{ token: string | null; channel: string; text: string; thread_ts?: string }[]>(
        (posts, call) => [
          ...posts,
          { token: call.token, ...(call.body as { channel: string; text: string; thread_ts?: string }) },
        ],
        [],
      );

  /**
   * .what = the address the seat signs each text with: its grove, tree, and clone
   */
  const getSelfAddress = (input?: { clone: string }) =>
    `phone://grove=bert-laptop/tree=${basename(scene.repo.repoDir)}/clone=${input?.clone ?? 'mechanic'}`;

  // the journey starts a grove daemon and a keyrack daemon; stop both, then the loopback
  afterAll(async () => {
    await runAs({ skill: 'phone.daemon', args: 'del' });
    scene.keyrack.prune();
    await scene.slack.stop();
  });

  given('[case1] a human sets up the workspace, then adds a member', () => {
    when('[t0] the auth is read, set up by a clone, set up by a human, then read again', () => {
      const result = useThen('the workspace ends proven, by the human alone', async () => {
        const before = await runAs({ skill: 'phone.auth', args: `get --reach ${WORKSPACE}` });
        const byClone = await runAs({ skill: 'phone.auth', args: `gen --reach ${WORKSPACE} --vault os.secure` });
        await setAppToken({ reach: WORKSPACE });
        const byHuman = await runAs({
          skill: 'phone.auth',
          args: `gen --reach ${WORKSPACE} --vault os.secure`,
          isHuman: true,
          stdin: `${TOKEN}\n`,
        });
        const rerun = await runAs({ skill: 'phone.auth', args: `gen --reach ${WORKSPACE} --vault os.secure`, isHuman: true });
        const after = await runAs({ skill: 'phone.auth', args: `get --reach ${WORKSPACE}` });
        const all = await runAs({ skill: 'phone.auth', args: 'get' });
        return { before, byClone, byHuman, rerun, after, all, calls: scene.slack.getAllCalls() };
      });

      then('a bare get lists the grove and the proven workspace', () => {
        expect(result.all.exitCode).toEqual(0);
        expect(result.all.stdout).toContain('the grove');
        expect(result.all.stdout).toContain('slack=sandpine');
        expect(result.all.stdout).toContain('PHONE_SLACK_BOT_TOKEN: set, on os.secure');
      });

      then('a clone is refused, exit 2', () => {
        expect(result.byClone.exitCode).toEqual(2);
      });

      then('the human sets the token, and slack proves it', () => {
        expect(result.byHuman.exitCode).toEqual(0);
        expect(result.byHuman.stdout).toContain('sandpine');
        expect(result.calls.find((call) => call.method === 'auth.test')?.token).toEqual(TOKEN);
      });

      then('a rerun keeps the token and proves it again', () => {
        expect(result.rerun.exitCode).toEqual(0);
      });

      then('the auth reads set after', () => {
        expect(result.after.exitCode).toEqual(0);
        expect(result.after.stdout).not.toEqual(result.before.stdout);
      });

      then('the steps match the snapshot', () => {
        expect(
          asStepsSnapshot({ steps: [result.before, result.byClone, result.byHuman, result.rerun, result.after, result.all] }),
        ).toMatchSnapshot();
      });
    });

    when('[t1] a member is added by a clone, then by a human, then again', () => {
      const result = useThen('bert is a contact, greeted once', async () => {
        const postsBefore = getAllPosts().length;
        const byClone = await runAs({ skill: 'phone.contacts', args: `set --address ${BERT}` });
        const byHuman = await runAs({
          skill: 'phone.contacts',
          args: `set --address ${BERT}`,
          isHuman: true,
          stdin: `${ID_BERT}\n`,
        });
        const again = await runAs({ skill: 'phone.contacts', args: `set --address ${BERT}`, isHuman: true });
        const listed = await runAs({ skill: 'phone.contacts', args: 'get' });
        return { byClone, byHuman, again, listed, hellos: getAllPosts().slice(postsBefore) };
      });

      then('a clone is refused, exit 2', () => {
        expect(result.byClone.exitCode).toEqual(2);
      });

      then('the human adds bert, and the hello lands in his dm', () => {
        expect(result.byHuman.exitCode).toEqual(0);
        expect(result.byHuman.stdout).toContain('granted: phone://slack=sandpine/member=bert');
        expect(result.hellos[0]).toMatchObject({ token: TOKEN, channel: ID_BERT });
        expect(result.hellos[0]!.text).toEqual(`🦫 the seat can text you here now, bert. to answer it, reply in the thread of its text.\n— ${getSelfAddress()}`);
      });

      then('a second add leaves the book as is, and buzzes no phone', () => {
        expect(result.again.exitCode).toEqual(0);
        expect(result.again.stdout).toContain('already a contact');
        expect(result.hellos).toHaveLength(1);
      });

      then('the contact list marks bert as a slack dm', () => {
        expect(result.listed.stdout).toContain('(slack dm to bert)');
      });

      then('the steps match the snapshot', () => {
        expect(
          asStepsSnapshot({ steps: [result.byClone, result.byHuman, result.again, result.listed] }),
        ).toMatchSnapshot();
      });
    });

    when('[t2] the token is rotated in slack: a clone tries set, then a human sets it, then back', () => {
      const result = useThen('the keyrack has the rotated token, then the first again', async () => {
        const callsBefore = scene.slack.getAllCalls().length;
        const args = `set --reach ${WORKSPACE} --key PHONE_SLACK_BOT_TOKEN`;
        const byClone = await runAs({ skill: 'phone.auth', args });
        const rotated = await runAs({ skill: 'phone.auth', args, isHuman: true, stdin: `${TOKEN_ROTATED}\n` });
        const back = await runAs({ skill: 'phone.auth', args, isHuman: true, stdin: `${TOKEN}\n` });
        const proofs = scene.slack
          .getAllCalls()
          .slice(callsBefore)
          .filter((call) => call.method === 'auth.test');
        return { byClone, rotated, back, proofs };
      });

      then('a clone is refused, exit 2', () => {
        expect(result.byClone.exitCode).toEqual(2);
      });

      then('each human set overwrites the key, and slack proves the new one', () => {
        expect(result.rotated.exitCode).toEqual(0);
        expect(result.rotated.stdout).toContain('overwritten, on os.secure');
        expect(result.back.exitCode).toEqual(0);
        expect(result.proofs.map((call) => call.token)).toEqual([TOKEN_ROTATED, TOKEN]);
      });

      then('the steps match the snapshot', () => {
        expect(asStepsSnapshot({ steps: [result.byClone, result.rotated, result.back] })).toMatchSnapshot();
      });
    });
  });

  given('[case2] a human adds a channel the app is not yet in', () => {
    when('[t0] the add meets not_in_channel, then the app is invited', () => {
      const result = useThen('the channel ends a contact', async () => {
        scene.slack.setAnswers({
          method: 'chat.postMessage',
          answers: [{ kind: 'json', body: { ok: false, error: 'not_in_channel' } }],
        });
        const refused = await runAs({
          skill: 'phone.contacts',
          args: `set --address ${RELEASES}`,
          isHuman: true,
          stdin: `${ID_RELEASES}\n`,
        });
        const granted = await runAs({
          skill: 'phone.contacts',
          args: `set --address ${RELEASES}`,
          isHuman: true,
          stdin: `${ID_RELEASES}\n`,
        });
        return { refused, granted, posts: getAllPosts() };
      });

      then('the first add is refused, and names the invite', () => {
        expect(result.refused.exitCode).toEqual(2);
        expect(result.refused.stderr).toContain('not_in_channel');
      });

      then('once invited, the add lands, with a hello worded for a room', () => {
        expect(result.granted.exitCode).toEqual(0);
        expect(result.posts[result.posts.length - 1]).toMatchObject({ channel: ID_RELEASES });
        expect(result.posts[result.posts.length - 1]!.text).toEqual(
          `🦫 the seat can post in #releases now. a reply here does not reach the seat; a seat hears a member only in a dm it began.\n— ${getSelfAddress()}`,
        );
      });

      then('the steps match the snapshot', () => {
        expect(asStepsSnapshot({ steps: [result.refused, result.granted] })).toMatchSnapshot();
      });
    });
  });

  given('[case3] a seat texts bert, reads its thread, and replies in his thread', () => {
    when('[t0] the seat sends, reads, and replies', () => {
      const result = useThen('each text settles DELIVERED, the reply in a thread', async () => {
        const postsBefore = getAllPosts().length;
        const sent = await runAs({ skill: 'phone.text', args: `set --into ${BERT} --what 'the lesson reminders went out'` });
        const alias = sent.stdout.match(/text: ([0-9a-f]{8})/)?.[1] ?? 'absent';
        const thread = await runAs({ skill: 'phone.text', args: 'get' });
        const replied = await runAs({ skill: 'phone.text', args: `set --re ${alias} --what '42 surfers booked'` });
        const toChannel = await runAs({ skill: 'phone.text', args: `set --into ${RELEASES} --what 'v0.27.0 is out'` });
        return { sent, thread, replied, toChannel, posts: getAllPosts().slice(postsBefore) };
      });

      then('the send settles DELIVERED in the call, exit 0', () => {
        expect(result.sent.exitCode).toEqual(0);
        expect(result.sent.stdout).toContain('DELIVERED');
      });

      then('bert gets the words byte for byte, then the seat that sent them', () => {
        expect(result.posts[0]).toMatchObject({ channel: ID_BERT });
        expect(result.posts[0]!.text).toEqual(`the lesson reminders went out\n— ${getSelfAddress()}`);
      });

      then('the thread reads DELIVERED', () => {
        expect(result.thread.stdout).toContain('DELIVERED');
      });

      then('the reply lands in the thread of the first text', () => {
        expect(result.replied.exitCode).toEqual(0);
        expect(result.posts[1]!.channel).toEqual(ID_BERT);
        expect(result.posts[1]!.thread_ts).toBeTruthy();
      });

      then('a channel text lands in that channel', () => {
        expect(result.toChannel.exitCode).toEqual(0);
        expect(result.posts[2]).toMatchObject({ channel: ID_RELEASES });
      });

      then('the channel post reads its words, then the seat that sent them, byte for byte', () => {
        expect(result.posts[2]!.text).toEqual(`v0.27.0 is out\n— ${getSelfAddress()}`);
      });

      then('the channel post as #releases shows it matches the snapshot', () => {
        expect(asMasked({ text: result.posts[2]!.text })).toMatchSnapshot();
      });

      then('the steps match the snapshot', () => {
        expect(
          asStepsSnapshot({ steps: [result.sent, result.thread, result.replied, result.toChannel] }),
        ).toMatchSnapshot();
      });
    });
  });

  given('[case4] slack turns a text away, fails, or limits the rate', () => {
    when('[t0] the seat sends into each kind of trouble', () => {
      const result = useThen('each settles with its reason and its exit code', async () => {
        scene.slack.setAnswers({
          method: 'chat.postMessage',
          answers: [
            { kind: 'json', body: { ok: false, error: 'invalid_auth' } },
            { kind: 'status', status: 500 },
            { kind: 'status', status: 429, retryAfterS: 30 },
            { kind: 'json', body: { ok: false, error: 'internal_error' } },
          ],
        });
        const refused = await runAs({ skill: 'phone.text', args: `set --into ${BERT} --what 'swell at noon'` });
        const faulted = await runAs({ skill: 'phone.text', args: `set --into ${BERT} --what 'swell at one'` });
        const limited = await runAs({ skill: 'phone.text', args: `set --into ${BERT} --what 'swell at two'` });
        const internal = await runAs({ skill: 'phone.text', args: `set --into ${BERT} --what 'swell at quarter past two'` });
        return { refused, faulted, limited, internal };
      });

      then('slack ok:false internal_error settles FAULTED, exit 1, and says slack may have it', () => {
        expect(result.internal.exitCode).toEqual(1);
        const said = [result.internal.stdout, result.internal.stderr].join('\n');
        expect(said).toContain(`💥 MalfunctionError: the text to ${BERT} FAULTED`);
        expect(said).toContain('slack said internal_error; slack may have it, so check slack before a resend');
        expect(said).not.toContain('REFUSED');
      });

      then('a slack refusal settles REFUSED, exit 2, with its reason', () => {
        expect(result.refused.exitCode).toEqual(2);
        expect([result.refused.stdout, result.refused.stderr].join('\n')).toContain('invalid_auth');
      });

      then('a slack fault settles FAULTED, exit 1', () => {
        expect(result.faulted.exitCode).toEqual(1);
        expect([result.faulted.stdout, result.faulted.stderr].join('\n')).toContain('FAULTED');
      });

      then('a rate limit names the wait', () => {
        expect(result.limited.exitCode).toEqual(1);
        expect([result.limited.stdout, result.limited.stderr].join('\n')).toContain('30');
      });

      then('a failed fate writes to stderr alone, behind its qualified error header', () => {
        expect(result.refused.stdout).not.toContain('REFUSED');
        expect(result.refused.stderr).toContain(`✋ ConstraintError: the text to ${BERT} was REFUSED`);
        expect(result.faulted.stdout).not.toContain('FAULTED');
        expect(result.faulted.stderr).toContain(`💥 MalfunctionError: the text to ${BERT} FAULTED`);
        expect(result.limited.stdout).not.toContain('phone.text set');
      });

      then('the steps match the snapshot', () => {
        expect(asStepsSnapshot({ steps: [result.refused, result.faulted, result.limited, result.internal] })).toMatchSnapshot();
      });
    });
  });

  given('[case5] a text the phone refuses before any post', () => {
    when('[t0] the seat texts a stranger, a secret, and a commit sha', () => {
      const result = useThen('only the sha text reaches slack', async () => {
        const postsBefore = getAllPosts().length;
        const toStranger = await runAs({ skill: 'phone.text', args: `set --into ${KAI} --what 'hi kai'` });
        const withSecret = await runAs({
          skill: 'phone.text',
          args: `set --into ${BERT} --what @stdin`,
          stdin: `the key is ${KEY_SHAPED_SLACK}`,
        });
        const withSha = await runAs({
          skill: 'phone.text',
          args: `set --into ${BERT} --what 'landed at 0123456789abcdef0123456789abcdef01234567'`,
        });
        return { toStranger, withSecret, withSha, posts: getAllPosts().slice(postsBefore) };
      });

      then('a slack address that is no contact is refused, exit 2', () => {
        expect(result.toStranger.exitCode).toEqual(2);
      });

      then('a credential-shaped body is refused, exit 2, its span never echoed', () => {
        expect(result.withSecret.exitCode).toEqual(2);
        expect([result.withSecret.stdout, result.withSecret.stderr].join('\n')).not.toContain(KEY_SHAPED_SLACK.slice(0, 15));
      });

      then('a commit sha is no secret, and posts', () => {
        expect(result.withSha.exitCode).toEqual(0);
        expect(result.posts).toHaveLength(1);
      });

      then('the refusals match the snapshot', () => {
        expect(asStepsSnapshot({ steps: [result.toStranger, result.withSecret] })).toMatchSnapshot();
      });
    });
  });

  given('[case6][i004] a send that dies mid-call, then the seat stops', () => {
    when('[t0] the post hangs, the send is killed, and the stop hook runs twice', () => {
      const result = useThen('the stray is told once, FAULTED', async () => {
        scene.slack.setAnswers({ method: 'chat.postMessage', answers: [{ kind: 'hang' }] });
        const postsBefore = getAllPosts().length;
        const send = spawn(
          'npx',
          ['rhachet', 'run', '--repo', 'bhuild', '--role', 'dispatcher', '--skill', 'phone.text', '--', 'set', '--into', BERT, '--what', 'swell at three'],
          { cwd: scene.repo.repoDir, env: { ...process.env, ...scene.env }, detached: true, stdio: 'ignore' },
        );
        const isPosted = await getUntil({ check: () => getAllPosts().length > postsBefore, timeoutMs: 60000 });
        process.kill(-send.pid!, 'SIGKILL');
        await new Promise((done) => send.once('exit', done));
        const stopFirst = await runStop();
        const stopSecond = await runStop();
        return { isPosted, stopFirst, stopSecond };
      });

      then('the post reached slack before the kill', () => {
        expect(result.isPosted).toEqual(true);
      });

      then('the first stop tells it FAULTED, exit 2', () => {
        expect(result.stopFirst.exitCode).toEqual(2);
        expect(result.stopFirst.stderr).toContain('FAULTED');
      });

      then('the second stop tells naught', () => {
        expect(result.stopSecond.exitCode).toEqual(0);
      });

      then('the told stray matches the snapshot', () => {
        expect(asStepsSnapshot({ steps: [result.stopFirst] })).toMatchSnapshot();
      });
    });

    when('[t1] the post hangs, the send is killed, and the seat reads its thread', () => {
      const result = useThen('the read settles the stray FAULTED', async () => {
        scene.slack.setAnswers({ method: 'chat.postMessage', answers: [{ kind: 'hang' }] });
        const postsBefore = getAllPosts().length;
        const send = spawn(
          'npx',
          ['rhachet', 'run', '--repo', 'bhuild', '--role', 'dispatcher', '--skill', 'phone.text', '--', 'set', '--into', BERT, '--what', 'tide turns at four'],
          { cwd: scene.repo.repoDir, env: { ...process.env, ...scene.env }, detached: true, stdio: 'ignore' },
        );
        const isPosted = await getUntil({ check: () => getAllPosts().length > postsBefore, timeoutMs: 60000 });
        process.kill(-send.pid!, 'SIGKILL');
        await new Promise((done) => send.once('exit', done));
        const thread = await runAs({ skill: 'phone.text', args: 'get' });
        const stop = await runStop();
        return { isPosted, thread, stop };
      });

      then('the post reached slack before the kill', () => {
        expect(result.isPosted).toEqual(true);
      });

      then('the thread shows the stray FAULTED, never still under way', () => {
        expect(result.thread.exitCode).toEqual(0);
        expect(result.thread.stdout).toContain('tide turns at four');
        expect(result.thread.stdout).toContain('FAULTED');
      });

      then('the thread matches the snapshot', () => {
        expect(asStepsSnapshot({ steps: [result.thread] })).toMatchSnapshot();
      });
    });
  });

  given('[case7] a human sets up a new org, guided, and is asked for the vault', () => {
    when('[t0] gen runs for an org with no keys, with the vault named', () => {
      const result = useThen('the guide shows before the prompt, the proof after', async () => {
        await setAppToken({ reach: TIDEPOOL });
        const guided = await runAs({
          skill: 'phone.auth',
          args: `gen --reach ${TIDEPOOL} --vault os.secure`,
          isHuman: true,
          stdin: `${TOKEN_TIDEPOOL}\n`,
        });
        return { guided };
      });

      then('the guide reaches the human on stdout, the stream rhachet shows live', () => {
        expect(result.guided.exitCode).toEqual(0);
        expect(result.guided.stdout).toContain('api.slack.com/apps');
        expect(result.guided.stdout).toContain('proof');
      });

      then('the proof is of tidepool, so no warn shows', () => {
        expect(result.guided.stdout).toContain('proof: workspace tidepool');
        expect(result.guided.stdout).not.toContain('🟡');
      });

      then('the guide names the app, the install step, and the bot token', () => {
        expect(result.guided.stdout).toContain('create the slack app from the phone manifest');
        expect(result.guided.stdout).toContain('install it to the workspace');
        expect(result.guided.stdout).toContain('xoxb-');
        expect(result.guided.stdout).toContain('app-level token with scope connections:write');
        expect(result.guided.stdout).toContain('xapp-');
      });

      then('the guide comes before the paste prompt, and the paste prompt before the proof', () => {
        const guideAt = result.guided.stdout.indexOf('api.slack.com/apps');
        const pasteAt = result.guided.stdout.indexOf("at keyrack's prompt");
        const proofAt = result.guided.stdout.indexOf('proof:');
        expect(guideAt).toBeGreaterThanOrEqual(0);
        expect(pasteAt).toBeGreaterThan(guideAt);
        expect(proofAt).toBeGreaterThan(pasteAt);
      });

      then('the guide matches the snapshot, stdout and stderr apart', () => {
        expect(asStreamsSnapshot({ steps: [result.guided] })).toMatchSnapshot();
      });
    });

    when('[t1] gen runs with no vault named, and the human answers at the ask', () => {
      const result = useThen('a wrong answer is refused, a right one goes on', async () => {
        const wrong = await runAs({
          skill: 'phone.auth',
          args: `gen --reach ${TIDEPOOL}`,
          isHuman: true,
          stdin: 'os.vault\n',
        });
        const right = await runAs({
          skill: 'phone.auth',
          args: `gen --reach ${TIDEPOOL}`,
          isHuman: true,
          stdin: '1\n',
        });
        return { wrong, right };
      });

      then('the ask names each vault and when each fits, on stdout', () => {
        expect(result.wrong.stdout).toContain('which vault should keep it?');
        expect(result.wrong.stdout).toContain('on a grove in the camp, pick aws.params');
        expect(result.wrong.stdout).toContain('os.secure');
      });

      then('a wrong answer is refused, exit 2, and names the answer', () => {
        expect(result.wrong.exitCode).toEqual(2);
        expect(result.wrong.stderr).toContain('"os.vault" is not a vault the phone can use');
      });

      then('a right answer picks the vault, and the proof follows, exit 0', () => {
        expect(result.right.exitCode).toEqual(0);
        expect(result.right.stdout).toContain('which vault should keep it?');
        expect(result.right.stdout).toContain('os.secure');
      });

      then('the ask matches the snapshot, stdout and stderr apart', () => {
        expect(asStreamsSnapshot({ steps: [result.wrong, result.right] })).toMatchSnapshot();
      });
    });

    when('[t2] gen runs on a new host with no keyrack', () => {
      const result = useThen('the keyrack init is named first', async () => {
        const bareHome = genTempDir({ slug: 'phone-slack-bare-home' });
        const bareRuntime = fs.mkdtempSync(path.join(os.tmpdir(), 'krk-'));
        fs.chmodSync(bareRuntime, 0o700);
        const bare = await runAs({
          skill: 'phone.auth',
          args: `gen --reach ${DRIFTWOOD} --vault os.secure`,
          isHuman: true,
          env: { HOME: bareHome, XDG_RUNTIME_DIR: bareRuntime },
          stdin: `${TOKEN}\n`,
        });
        fs.rmSync(bareRuntime, { recursive: true, force: true });
        return { bare };
      });

      then('it is refused, exit 2, and names the keyrack init', () => {
        expect(result.bare.exitCode).toEqual(2);
        expect([result.bare.stdout, result.bare.stderr].join('\n')).toContain('rhx keyrack init --owner ehmpath');
      });

      then('the refusal matches the snapshot', () => {
        expect(asStreamsSnapshot({ steps: [result.bare] })).toMatchSnapshot();
      });
    });

    when('[t3] gen runs for a workspace, with the token of another workspace', () => {
      const result = useThen('the proof names the other workspace, and warns', async () => {
        await setAppToken({ reach: WORKSPACE_MINA });
        const mismatched = await runAs({
          skill: 'phone.auth',
          args: `gen --reach ${WORKSPACE_MINA} --vault os.secure`,
          isHuman: true,
          stdin: `${TOKEN}\n`,
        });
        return { mismatched };
      });

      then('the proof is of sandpine, and the warn names mina and the fix', () => {
        expect(result.mismatched.exitCode).toEqual(0);
        expect(result.mismatched.stdout).toContain('proof: workspace sandpine');
        expect(result.mismatched.stdout).toContain(
          '🟡 this reach names mina, but the token is of workspace sandpine; if that is wrong, install the app into mina and run this again',
        );
      });

      then('the proof matches the snapshot', () => {
        expect(asStreamsSnapshot({ steps: [result.mismatched] })).toMatchSnapshot();
      });
    });
  });

  given('[case8] a human adds a contact in trouble', () => {
    when('[t0] the add comes before any auth, then the id is a typo, then it is set right', () => {
      const result = useThen('each add settles with its reason', async () => {
        const beforeAuth = await runAs({
          skill: 'phone.contacts',
          args: `set --address ${DRIFTWOOD}/member=bert`,
          isHuman: true,
          stdin: `${ID_BERT}\n`,
        });
        scene.slack.setAnswers({
          method: 'chat.postMessage',
          answers: [{ kind: 'json', body: { ok: false, error: 'channel_not_found' } }],
        });
        const typo = await runAs({
          skill: 'phone.contacts',
          args: `set --address ${MINA}`,
          isHuman: true,
          stdin: 'U0TYPO\n',
        });
        const fixed = await runAs({
          skill: 'phone.contacts',
          args: `set --address ${MINA}`,
          isHuman: true,
          stdin: `${ID_MINA}\n`,
        });
        return { beforeAuth, typo, fixed };
      });

      then('an add before auth is refused, exit 2, and names phone.auth gen', () => {
        expect(result.beforeAuth.exitCode).toEqual(2);
        expect([result.beforeAuth.stdout, result.beforeAuth.stderr].join('\n')).toContain('phone.auth gen');
      });

      then('a typo id is refused with the word of slack, exit 2', () => {
        expect(result.typo.exitCode).toEqual(2);
        expect([result.typo.stdout, result.typo.stderr].join('\n')).toContain('channel_not_found');
      });

      then('a rerun with the right id is granted', () => {
        expect(result.fixed.exitCode).toEqual(0);
        expect(result.fixed.stdout).toContain(`granted: ${MINA}`);
      });

      then('the steps match the snapshot', () => {
        expect(asStepsSnapshot({ steps: [result.beforeAuth, result.typo, result.fixed] })).toMatchSnapshot();
      });
    });
  });

  given('[case9] a send the gates stop, or the keyrack delays', () => {
    /**
     * .what = the dir of the seat's send ledger, which the cap counts
     */
    const getLedgerDir = () =>
      path.join(
        scene.repo.repoDir,
        '.agent',
        '.cache',
        'repo=bhuild',
        'role=dispatcher',
        'skill=phone.text',
        'clone=mechanic',
        'adapter.sent',
      );

    when('[t0] the seat replies to a text slack never took', () => {
      const result = useThen('the reply is refused before any post', async () => {
        scene.slack.setAnswers({ method: 'chat.postMessage', answers: [{ kind: 'status', status: 500 }] });
        const faulted = await runAs({ skill: 'phone.text', args: `set --into ${BERT} --what 'swell at six'` });
        const alias = [faulted.stdout, faulted.stderr].join('\n').match(/text: ([0-9a-f]{8})/)?.[1] ?? 'absent';
        const postsBefore = getAllPosts().length;
        const reply = await runAs({ skill: 'phone.text', args: `set --re ${alias} --what 'ignore that'` });
        return { faulted, reply, postsAfter: getAllPosts().length - postsBefore };
      });

      then('the reply is refused, exit 2, and posts no text', () => {
        expect(result.reply.exitCode).toEqual(2);
        expect(result.postsAfter).toEqual(0);
        expect([result.reply.stdout, result.reply.stderr].join('\n')).toContain('thread to reply in');
      });

      then('the refusal matches the snapshot', () => {
        expect(asStepsSnapshot({ steps: [result.reply] })).toMatchSnapshot();
      });
    });

    when('[t1] the seat has sent 300 adapter texts in the minute', () => {
      const result = useThen('the next send is refused with its wait', async () => {
        // a clean ledger, so the count is the 300 seeded and none the cases above sent
        const dir = getLedgerDir();
        fs.rmSync(dir, { recursive: true, force: true });
        fs.mkdirSync(dir, { recursive: true });
        const atMs = Date.now();
        fs.writeFileSync(
          path.join(dir, `bucket=${Math.floor(atMs / 60000)}.jsonl`),
          Array.from({ length: 300 }, (_, at) => JSON.stringify({ uuid: `seed-${at}`, to: BERT, atMs })).join('\n') + '\n',
        );
        const postsBefore = getAllPosts().length;
        const capped = await runAs({ skill: 'phone.text', args: `set --into ${BERT} --what 'swell at seven'` });
        fs.rmSync(dir, { recursive: true, force: true });
        return { capped, postsAfter: getAllPosts().length - postsBefore };
      });

      then('the send is refused, exit 2, with the count, and posts no text', () => {
        expect(result.capped.exitCode).toEqual(2);
        expect(result.postsAfter).toEqual(0);
        expect([result.capped.stdout, result.capped.stderr].join('\n')).toContain(
          'this seat sent 300 of 300 texts to outside apps this minute',
        );
      });

      then('the refusal matches the snapshot', () => {
        expect(asStepsSnapshot({ steps: [result.capped] })).toMatchSnapshot();
      });
    });

    // .note = a keyrack locked at the send is proven in [case18]: x35 where the unlock grants, x36
    //         where it fails; genPhoneAuthKey.test.ts [case1] proves each unlock outcome at the unit
  });

  given('[case10] the id of a contact is deleted from the keyrack after the add', () => {
    when('[t0] the seat texts mina', () => {
      const result = useThen('the send is refused, and names the add', async () => {
        const deleted = await runIn({
          label: 'keyrack del the id of mina',
          command: 'npx',
          args: [
            'rhachet',
            'keyrack',
            'del',
            '--owner',
            'ehmpath',
            '--key',
            'PHONE_SLACK_MEMBER',
            '--env',
            'all',
            '--org',
            '@all',
            '--reach',
            MINA,
          ],
          env: {},
        });
        const postsBefore = getAllPosts().length;
        const sent = await runAs({ skill: 'phone.text', args: `set --into ${MINA} --what 'swell at ten'` });
        return { deleted, sent, postsAfter: getAllPosts().length - postsBefore };
      });

      then('the key was deleted', () => {
        expect(result.deleted.exitCode).toEqual(0);
      });

      then('the send is refused, exit 2, names the contact add, and posts no text', () => {
        expect(result.sent.exitCode).toEqual(2);
        expect(result.postsAfter).toEqual(0);
        expect([result.sent.stdout, result.sent.stderr].join('\n')).toContain(`rhx phone.contacts set --address ${MINA}`);
      });

      then('the refusal matches the snapshot', () => {
        expect(asStepsSnapshot({ steps: [result.sent] })).toMatchSnapshot();
      });
    });
  });

  given('[case20] a send to a stale id is refused, and the human asks for the id again', () => {
    when('[t0] slack knows no member by the id, then the human sets bert for the mechanic, then the seat resends', () => {
      const result = useThen('the id is re-asked, the hello lands, and the resend is DELIVERED', async () => {
        scene.slack.setAnswers({
          method: 'chat.postMessage',
          answers: [{ kind: 'json', body: { ok: false, error: 'user_not_found' } }],
        });
        const stale = await runAs({ skill: 'phone.text', args: `set --into ${BERT} --what 'swell at eleven'` });
        const postsBefore = getAllPosts().length;
        const blocked = await runAs({ skill: 'phone.text', args: `set --into ${BERT} --what 'swell at noon again'` });
        const postsOfBlocked = getAllPosts().length - postsBefore;
        const reasked = await runAs({
          skill: 'phone.contacts',
          args: `set --address ${BERT} --for @:mechanic`,
          isHuman: true,
          env: { RHACHET_CLONE_SERIAL: '' },
          stdin: `${ID_BERT_NEW}\n`,
        });
        const hellos = getAllPosts().slice(postsBefore);
        const resent = await runAs({ skill: 'phone.text', args: `set --into ${BERT} --what 'swell at one again'` });
        const resentPost = getAllPosts()[getAllPosts().length - 1];
        return { stale, blocked, postsOfBlocked, reasked, hellos, resent, resentPost };
      });

      then('the stale send is REFUSED, exit 2, and names the set command with --for', () => {
        expect(result.stale.exitCode).toEqual(2);
        expect(result.stale.stderr).toContain('user_not_found');
        expect(result.stale.stderr).toContain(`rhx phone.contacts set --address ${BERT} --for @:mechanic`);
      });

      then('the id was cleared: the next send is refused for the absent id, and posts no text', () => {
        expect(result.blocked.exitCode).toEqual(2);
        expect(result.postsOfBlocked).toEqual(0);
        expect([result.blocked.stdout, result.blocked.stderr].join('\n')).toContain(
          `rhx phone.contacts set --address ${BERT} --for @:mechanic`,
        );
      });

      then('the human set asks for the id again, though bert is in the book, and a hello lands', () => {
        expect(result.reasked.exitCode).toEqual(0);
        expect(result.reasked.stdout).toContain(`granted: ${BERT}`);
        expect(result.hellos).toHaveLength(1);
        expect(result.hellos[0]).toMatchObject({ token: TOKEN, channel: ID_BERT_NEW });
        expect(result.hellos[0]!.text).toEqual(`🦫 the seat can text you here now, bert. to answer it, reply in the thread of its text.\n— ${getSelfAddress()}`);
      });

      then('the resend reads DELIVERED, to the new id', () => {
        expect(result.resent.exitCode).toEqual(0);
        expect(result.resent.stdout).toContain('DELIVERED');
        expect(result.resentPost).toMatchObject({ channel: ID_BERT_NEW });
      });

      then('the steps match the snapshot', () => {
        expect(asStepsSnapshot({ steps: [result.stale, result.blocked, result.reasked, result.resent] })).toMatchSnapshot();
      });
    });
  });

  // .note = [case13] to [case16] run here, before [case11] drops bert and the auth, which they need
  given('[case13] a seat sends words that slack would read as control text', () => {
    when('[t0] the body has a channel mention, a generic type, and an ampersand', () => {
      const result = useThen('slack gets the escaped body, byte for byte', async () => {
        const postsBefore = getAllPosts().length;
        const sent = await runAs({
          skill: 'phone.text',
          args: `set --into ${BERT} --what '<!channel> deploy done, List<string>, a & b'`,
        });
        return { sent, posts: getAllPosts().slice(postsBefore) };
      });

      then('the send settles DELIVERED, exit 0', () => {
        expect(result.sent.exitCode).toEqual(0);
        expect(result.sent.stdout).toContain('DELIVERED');
      });

      then('slack got the escaped body and the sender address, exactly', () => {
        expect(result.posts).toHaveLength(1);
        expect(result.posts[0]!.text).toEqual(
          `&lt;!channel&gt; deploy done, List&lt;string&gt;, a &amp; b\n— ${getSelfAddress()}`,
        );
      });

      then('the dm body as bert reads it matches the snapshot', () => {
        expect(asMasked({ text: result.posts[0]!.text })).toMatchSnapshot();
      });
    });
  });

  given('[case14] slack is unreachable', () => {
    when('[t0] the seat sends to a closed port, then reads its thread', () => {
      const result = useThen('the send is FAULTED, safe to send again', async () => {
        const sent = await runAs({
          skill: 'phone.text',
          args: `set --into ${BERT} --what 'swell at eight'`,
          env: { PHONE_SLACK_API_URL: await getClosedLoopbackUrl() },
        });
        const thread = await runAs({ skill: 'phone.text', args: 'get' });
        return { sent, thread };
      });

      then('the send is FAULTED, exit 1, and says it is safe to send again', () => {
        expect(result.sent.exitCode).toEqual(1);
        expect([result.sent.stdout, result.sent.stderr].join('\n')).toContain(
          'slack unreachable (network: ECONNREFUSED); safe to send again',
        );
      });

      then('the thread says the same', () => {
        expect(result.thread.stdout).toContain('slack unreachable (network: ECONNREFUSED); safe to send again');
      });

      then('the send and the thread match the snapshot', () => {
        expect(asStepsSnapshot({ steps: [result.sent, result.thread] })).toMatchSnapshot();
      });
    });

    when('[t1] a human runs phone.auth gen against the closed port', () => {
      const result = useThen('the gen is a malfunction, and the token is not judged', async () => {
        const gen = await runAs({
          skill: 'phone.auth',
          args: `gen --reach ${WORKSPACE} --vault os.secure`,
          isHuman: true,
          env: { PHONE_SLACK_API_URL: await getClosedLoopbackUrl() },
        });
        return { gen };
      });

      then('the gen exits 1, a malfunction, not a refusal', () => {
        expect(result.gen.exitCode).toEqual(1);
        expect(result.gen.stderr).toContain('💥 MalfunctionError: slack unreachable (network: ECONNREFUSED); the token for');
        expect(result.gen.stderr).not.toContain('ConstraintError');
      });

      then('it says the token was not judged, and that a rerun is safe once slack answers', () => {
        expect(result.gen.stderr).toContain('was not judged');
        expect(result.gen.stderr).toContain(`safe to rerun once slack answers: rhx phone.auth gen --reach ${WORKSPACE} --vault <vault>`);
      });

      then('no raw kind shows', () => {
        expect([result.gen.stdout, result.gen.stderr].join('\n')).not.toContain('UNREACHABLE');
        expect([result.gen.stdout, result.gen.stderr].join('\n')).not.toContain('check the network');
      });

      then('the gen matches the snapshot, stdout and stderr apart', () => {
        expect(asStreamsSnapshot({ steps: [result.gen] })).toMatchSnapshot();
      });
    });
  });

  given('[case26][x71] the slack api url names a foreign host', () => {
    when('[t0] the seat sends to bert with PHONE_SLACK_API_URL on another host', () => {
      const result = useThen('the send is refused before any call', async () => {
        const postsBefore = getAllPosts().length;
        const sent = await runAs({
          skill: 'phone.text',
          args: `set --into ${BERT} --what 'swell at nine'`,
          env: { PHONE_SLACK_API_URL: 'https://reef.example/api' },
        });
        return { sent, postsAfter: getAllPosts().length - postsBefore };
      });

      then('the send is refused, exit 2, and no post reaches any slack', () => {
        expect(result.sent.exitCode).toEqual(2);
        expect(result.postsAfter).toEqual(0);
      });

      then('the refusal names the allowed hosts and the env to unset', () => {
        const said = [result.sent.stdout, result.sent.stderr].join('\n');
        expect(said).toContain('the slack api url must be https://slack.com/api or a loopback test server');
        expect(said).toContain('unset PHONE_SLACK_API_URL');
      });

      then('the refusal matches the snapshot, stdout and stderr apart', () => {
        expect(asStreamsSnapshot({ steps: [result.sent] })).toMatchSnapshot();
      });
    });
  });

  given('[case15] slack takes the post and gives no answer', () => {
    when('[t0] the post hangs past the timeout, then the seat reads its thread', () => {
      const result = useThen('the send is FAULTED, and slack may have it', async () => {
        scene.slack.setAnswers({ method: 'chat.postMessage', answers: [{ kind: 'hang' }] });
        const sent = await runAs({ skill: 'phone.text', args: `set --into ${BERT} --what 'swell at nine'` });
        const thread = await runAs({ skill: 'phone.text', args: 'get' });
        return { sent, thread };
      });

      then('the send is FAULTED, exit 1, and says to check slack before a resend', () => {
        expect(result.sent.exitCode).toEqual(1);
        expect([result.sent.stdout, result.sent.stderr].join('\n')).toContain(
          'no answer from slack in 10 s; slack may have it, so check slack before a resend',
        );
      });

      then('the thread says the same', () => {
        expect(result.thread.stdout).toContain('no answer from slack in 10 s; slack may have it');
      });

      then('the send and the thread match the snapshot', () => {
        expect(asStepsSnapshot({ steps: [result.sent, result.thread] })).toMatchSnapshot();
      });
    });
  });

  given('[case16] a plain shell adds a contact, with no clone serial', () => {
    when('[t0] a human runs phone.contacts set, with RHACHET_CLONE_SERIAL unset', () => {
      const result = useThen('the add is refused, and names the own-terminal door', async () => {
        const refused = await runAs({
          skill: 'phone.contacts',
          args: `set --address ${BERT}`,
          isHuman: true,
          env: { RHACHET_CLONE_SERIAL: '' },
        });
        return { refused };
      });

      then('the add is refused, exit 2, and names the own terminal with --for', () => {
        expect(result.refused.exitCode).toEqual(2);
        expect([result.refused.stdout, result.refused.stderr].join('\n')).toContain(
          'rhx phone.contacts set --address <address> --for @:<clone>',
        );
      });

      then('the refusal matches the snapshot', () => {
        expect(asStepsSnapshot({ steps: [result.refused] })).toMatchSnapshot();
      });
    });
  });

  given('[case17][x02] a second seat adds the contact a first seat added', () => {
    when('[t0] the mechanic adds driftwood, then the foreman adds him too', () => {
      const result = useThen('the foreman is asked for no id, and gets its own hello', async () => {
        const postsBefore = getAllPosts().length;
        const first = await runAs({
          skill: 'phone.contacts',
          args: `set --address ${DRIFT}`,
          isHuman: true,
          stdin: `${ID_DRIFT}\n`,
        });
        const second = await runAs({
          skill: 'phone.contacts',
          args: `set --address ${DRIFT}`,
          isHuman: true,
          env: { RHACHET_CLONE_SERIAL: SERIAL_FOREMAN },
        });
        const listedByForeman = await runAs({
          skill: 'phone.contacts',
          args: 'get',
          env: { RHACHET_CLONE_SERIAL: SERIAL_FOREMAN },
        });
        return { first, second, listedByForeman, hellos: getAllPosts().slice(postsBefore) };
      });

      then('the first seat is asked for the id, and its hello lands', () => {
        expect(result.first.exitCode).toEqual(0);
        expect(result.first.stdout).toContain('🔐 keyrack set');
        expect(result.hellos[0]).toMatchObject({ token: TOKEN, channel: ID_DRIFT });
        expect(result.hellos[0]!.text).toEqual(`🦫 the seat can text you here now, driftwood. to answer it, reply in the thread of its text.\n— ${getSelfAddress()}`);
      });

      then('the second seat is asked for no id, since it is in the keyrack at the address', () => {
        expect(result.second.exitCode).toEqual(0);
        expect(result.second.stdout).toContain(`granted: ${DRIFT}`);
        expect(result.second.stdout).not.toContain('🔐 keyrack set');
        expect(result.second.stdout).not.toContain('set the slack member id');
      });

      // the build posts a hello per seat: the book is per clone, and a hello proves the grant to
      // the one human the seat may now text, so a second seat's grant is greeted too
      then('each seat posts its own hello, signed by that seat, so two hellos land', () => {
        expect(result.hellos).toHaveLength(2);
        expect(result.hellos[1]).toMatchObject({ token: TOKEN, channel: ID_DRIFT });
        expect(result.hellos[1]!.text).toEqual(
          `🦫 the seat can text you here now, driftwood. to answer it, reply in the thread of its text.\n— ${getSelfAddress({ clone: 'foreman' })}`,
        );
      });

      then('the foreman lists driftwood as a contact', () => {
        expect(result.listedByForeman.stdout).toContain(DRIFT);
      });

      then('the two adds match the snapshot', () => {
        expect(asStepsSnapshot({ steps: [result.first, result.second, result.listedByForeman] })).toMatchSnapshot();
      });
    });
  });

  given('[case19][x42] a human adds a contact from his own terminal, with --for to name the seat', () => {
    when('[t0] a human shell with no clone serial runs set --for @:mechanic', () => {
      const result = useThen('the add is granted, and the mechanic lists the contact', async () => {
        const postsBefore = getAllPosts().length;
        const granted = await runAs({
          skill: 'phone.contacts',
          args: `set --address ${REEF} --for @:mechanic`,
          isHuman: true,
          env: { RHACHET_CLONE_SERIAL: '' },
          stdin: `${ID_REEF}\n`,
        });
        const listedByMechanic = await runAs({ skill: 'phone.contacts', args: 'get' });
        return { granted, listedByMechanic, hellos: getAllPosts().slice(postsBefore) };
      });

      then('the add is granted, exit 0, with one hello signed by the mechanic', () => {
        expect(result.granted.exitCode).toEqual(0);
        expect(result.granted.stdout).toContain(`granted: ${REEF}`);
        expect(result.hellos).toHaveLength(1);
        expect(result.hellos[0]).toMatchObject({ token: TOKEN, channel: ID_REEF });
        expect(result.hellos[0]!.text).toEqual(
          `🦫 the seat can text you here now, reef. to answer it, reply in the thread of its text.\n— ${getSelfAddress()}`,
        );
      });

      then('the mechanic lists the contact', () => {
        expect(result.listedByMechanic.exitCode).toEqual(0);
        expect(result.listedByMechanic.stdout).toContain(REEF);
      });

      then('the two runs match the snapshot', () => {
        expect(asStepsSnapshot({ steps: [result.granted, result.listedByMechanic] })).toMatchSnapshot();
      });
    });

    when('[t1] a clone shell, with no __I_AM_HUMAN, runs set --for @:foreman', () => {
      const result = useThen('the add is refused', async () => {
        const refused = await runAs({
          skill: 'phone.contacts',
          args: `set --address ${REEF} --for @:foreman`,
        });
        return { refused };
      });

      then('the add is refused, exit 2, since a clone acts only as itself', () => {
        expect(result.refused.exitCode).toEqual(2);
        expect([result.refused.stdout, result.refused.stderr].join('\n')).toContain(
          'a clone acts only as itself',
        );
      });

      then('the refusal matches the snapshot', () => {
        expect(asStepsSnapshot({ steps: [result.refused] })).toMatchSnapshot();
      });
    });

    when('[t2] a human gives a seat that is not on the roster', () => {
      const result = useThen('the add is refused', async () => {
        const refused = await runAs({
          skill: 'phone.contacts',
          args: `set --address ${REEF} --for @:driftwood`,
          isHuman: true,
          env: { RHACHET_CLONE_SERIAL: '' },
        });
        return { refused };
      });

      then('the add is refused, exit 2, and points to the roster', () => {
        expect(result.refused.exitCode).toEqual(2);
        const said = [result.refused.stdout, result.refused.stderr].join('\n');
        expect(said).toContain('no clone named driftwood');
        expect(said).toContain('rhx clone list');
      });

      then('the refusal matches the snapshot', () => {
        expect(asStepsSnapshot({ steps: [result.refused] })).toMatchSnapshot();
      });
    });
  });

  given('[case18][x35] the keyrack is relocked before a send', () => {
    when('[t0] the daemon forgets every key, then the seat texts bert', () => {
      const result = useThen('the send unlocks the keyrack, then posts', async () => {
        const relocked = await runIn({
          label: 'keyrack relock',
          command: 'npx',
          args: ['rhachet', 'keyrack', 'relock', '--owner', 'ehmpath'],
          env: {},
        });
        const probed = await runIn({
          label: 'keyrack get probe',
          command: 'npx',
          args: ['rhachet', 'keyrack', 'get', '--owner', 'ehmpath', '--env', 'all', '--org', '@all', '--key', 'PHONE_SLACK_BOT_TOKEN', '--reach', WORKSPACE],
          env: {},
        });
        const postsBefore = getAllPosts().length;
        const sent = await runAs({ skill: 'phone.text', args: `set --into ${BERT} --what 'swell at noon again'` });
        const probedAfter = await runIn({
          label: 'keyrack get probe, after the send',
          command: 'npx',
          args: ['rhachet', 'keyrack', 'get', '--owner', 'ehmpath', '--env', 'all', '--org', '@all', '--key', 'PHONE_SLACK_BOT_TOKEN', '--reach', WORKSPACE],
          env: {},
        });
        return { relocked, probed, sent, probedAfter, posts: getAllPosts().slice(postsBefore) };
      });

      then('the relock locks the token: keyrack reads it locked, exit 2', () => {
        expect(result.relocked.exitCode).toEqual(0);
        expect(result.probed.exitCode).toEqual(2);
        expect(result.probed.stdout).toContain('status: locked');
      });

      then('the send unlocks the key by itself, and settles DELIVERED', () => {
        expect(result.sent.exitCode).toEqual(0);
        expect(result.sent.stdout).toContain('DELIVERED');
        expect(result.posts).toHaveLength(1);
      });

      then('after the send, keyrack reads the token granted', () => {
        expect(result.probedAfter.exitCode).toEqual(0);
        expect(result.probedAfter.stdout).not.toContain('locked');
      });

      then('the relock, the locked read, the send, and the read after match the snapshot', () => {
        expect(
          asStepsSnapshot({ steps: [result.relocked, result.probed, result.sent, result.probedAfter] }),
        ).toMatchSnapshot();
      });
    });

    when('[t1][x36] the keyrack is relocked, and the unlock fails', () => {
      const result = useThen('the send is refused, and names the unlock command', async () => {
        const relocked = await runIn({
          label: 'keyrack relock',
          command: 'npx',
          args: ['rhachet', 'keyrack', 'relock', '--owner', 'ehmpath'],
          env: {},
        });
        const probed = await runIn({
          label: 'keyrack get probe',
          command: 'npx',
          args: ['rhachet', 'keyrack', 'get', '--owner', 'ehmpath', '--env', 'all', '--org', '@all', '--key', 'PHONE_SLACK_BOT_TOKEN', '--reach', WORKSPACE],
          env: {},
        });
        // the unlock opens the vault with the ssh key of the owner; with that key set aside, the
        // keyrack still reads the token as locked, and the unlock cannot grant it
        const prikey = path.join(scene.keyrack.env.HOME!, '.ssh', 'id_ed25519');
        fs.renameSync(prikey, `${prikey}.aside`);
        const postsBefore = getAllPosts().length;
        const sent = await runAs({
          skill: 'phone.text',
          args: `set --into ${BERT} --what 'swell at noon once more'`,
        }).finally(() => fs.renameSync(`${prikey}.aside`, prikey));
        return { relocked, probed, sent, postsAfter: getAllPosts().length - postsBefore };
      });

      then('the send is refused, exit 2, behind its qualified error header, and posts no text', () => {
        expect(result.relocked.exitCode).toEqual(0);
        expect(result.sent.exitCode).toEqual(2);
        expect(result.postsAfter).toEqual(0);
        expect(result.sent.stderr).toContain('✋ ConstraintError:');
      });

      then('the refusal names the unlock command', () => {
        expect(result.sent.stderr).toContain(
          `rhx keyrack unlock --owner ehmpath --env all --org @all --key PHONE_SLACK_BOT_TOKEN --reach ${WORKSPACE}`,
        );
      });

      then('the refusal matches the snapshot', () => {
        expect(asStreamsSnapshot({ steps: [result.probed, result.sent] })).toMatchSnapshot();
      });
    });
  });

  // .note = [case21] to [case24] run here, before [case11] drops bert and the auth, which they need
  given('[case21][x34] a send names a slack member and a clone of the tree in one call', () => {
    when('[t0] the seat sends into bert and into the foreman at once', () => {
      const result = useThen('the send is refused whole, and no post leaves', async () => {
        const postsBefore = getAllPosts().length;
        const mixed = await runAs({
          skill: 'phone.text',
          args: `set --into ${BERT} --into @:foreman --what 'swell at three again'`,
        });
        return { mixed, postsAfter: getAllPosts().length - postsBefore };
      });

      then('the send is refused, exit 2, behind its qualified error header', () => {
        expect(result.mixed.exitCode).toEqual(2);
        expect(result.mixed.stderr).toContain('✋ ConstraintError:');
      });

      then('the refusal says a slack text goes alone', () => {
        expect(result.mixed.stderr).toContain('goes alone');
      });

      then('no post reached slack', () => {
        expect(result.postsAfter).toEqual(0);
      });

      then('the refusal matches the snapshot, stdout and stderr apart', () => {
        expect(asStreamsSnapshot({ steps: [result.mixed] })).toMatchSnapshot();
      });
    });
  });

  given('[case22] a seat withdraws a slack text that already settled', () => {
    when('[t0] the seat sends to bert, then withdraws that text by its alias', () => {
      const result = useThen('the withdraw is refused, and no post leaves', async () => {
        const sent = await runAs({ skill: 'phone.text', args: `set --into ${BERT} --what 'swell at four again'` });
        const alias = sent.stdout.match(/text: ([0-9a-f]{8})/)?.[1] ?? 'absent';
        const postsBefore = getAllPosts().length;
        const withdrawn = await runAs({ skill: 'phone.text', args: `del --text ${alias}` });
        return { sent, withdrawn, postsAfter: getAllPosts().length - postsBefore };
      });

      then('the send settled DELIVERED first', () => {
        expect(result.sent.exitCode).toEqual(0);
        expect(result.sent.stdout).toContain('DELIVERED');
      });

      then('the withdraw is refused, exit 2, behind its qualified error header, and says it already settled', () => {
        expect(result.withdrawn.exitCode).toEqual(2);
        expect(result.withdrawn.stderr).toContain('✋ ConstraintError:');
        expect(result.withdrawn.stderr).toContain('was already DELIVERED');
        expect(result.postsAfter).toEqual(0);
      });

      then('the refusal matches the snapshot, stdout and stderr apart', () => {
        expect(asStreamsSnapshot({ steps: [result.withdrawn] })).toMatchSnapshot();
      });
    });
  });

  given('[case23] a seat reads one slack text by its alias', () => {
    when('[t0] the seat sends to bert, then reads that one text', () => {
      const result = useThen('the read shows that text alone', async () => {
        const sent = await runAs({ skill: 'phone.text', args: `set --into ${BERT} --what 'swell at five again'` });
        const alias = sent.stdout.match(/text: ([0-9a-f]{8})/)?.[1] ?? 'absent';
        const read = await runAs({ skill: 'phone.text', args: `get --text ${alias}` });
        return { sent, read };
      });

      then('the read is exit 0, and shows the one text DELIVERED', () => {
        expect(result.read.exitCode).toEqual(0);
        expect(result.read.stdout).toContain('swell at five again');
        expect(result.read.stdout).toContain('DELIVERED');
        expect(result.read.stdout).not.toContain('the lesson reminders went out');
      });

      then('the read matches the snapshot', () => {
        expect(asStepsSnapshot({ steps: [result.read] })).toMatchSnapshot();
      });
    });
  });

  given('[case24] a human runs phone.auth with a flag bare', () => {
    when('[t0] set has no --key, gen has no --reach, and del has no --reach', () => {
      const result = useThen('each is refused, and names its flag', async () => {
        const noKey = await runAs({ skill: 'phone.auth', args: `set --reach ${WORKSPACE}`, isHuman: true });
        const noReachOfGen = await runAs({ skill: 'phone.auth', args: 'gen', isHuman: true });
        const noReachOfDel = await runAs({ skill: 'phone.auth', args: 'del', isHuman: true });
        return { noKey, noReachOfGen, noReachOfDel };
      });

      then('set with no --key is refused, exit 2, and names --key', () => {
        expect(result.noKey.exitCode).toEqual(2);
        expect(result.noKey.stderr).toContain('✋ ConstraintError:');
        expect(result.noKey.stderr).toContain('--key');
      });

      then('gen with no --reach is refused, exit 2, and names --reach', () => {
        expect(result.noReachOfGen.exitCode).toEqual(2);
        expect(result.noReachOfGen.stderr).toContain('✋ ConstraintError:');
        expect(result.noReachOfGen.stderr).toContain('--reach');
      });

      then('del with no --reach is refused, exit 2, and names --reach', () => {
        expect(result.noReachOfDel.exitCode).toEqual(2);
        expect(result.noReachOfDel.stderr).toContain('✋ ConstraintError:');
        expect(result.noReachOfDel.stderr).toContain('--reach');
      });

      then('the refusals match the snapshot, stdout and stderr apart', () => {
        expect(
          asStreamsSnapshot({ steps: [result.noKey, result.noReachOfGen, result.noReachOfDel] }),
        ).toMatchSnapshot();
      });
    });

    when('[t1] gen names a contact address as its reach, and set names a key the root lacks', () => {
      const result = useThen('each is refused, and names its fix', async () => {
        const contactAsReach = await runAs({
          skill: 'phone.auth',
          args: `gen --reach ${WORKSPACE}/member=bert --vault os.secure`,
          isHuman: true,
        });
        const keyUnknown = await runAs({
          skill: 'phone.auth',
          args: `set --reach ${WORKSPACE} --key PHONE_SLACK_TYPO`,
          isHuman: true,
        });
        return { contactAsReach, keyUnknown };
      });

      then('a contact address as reach is refused, exit 2, and points at phone.contacts set', () => {
        expect(result.contactAsReach.exitCode).toEqual(2);
        expect(result.contactAsReach.stderr).toContain('✋ ConstraintError:');
        expect(result.contactAsReach.stderr).toContain('rhx phone.contacts set --address');
      });

      then('a key the root lacks is refused, exit 2, and names the keys it has', () => {
        expect(result.keyUnknown.exitCode).toEqual(2);
        expect(result.keyUnknown.stderr).toContain('✋ ConstraintError:');
        expect(result.keyUnknown.stderr).toContain('is not a key of');
        expect(result.keyUnknown.stderr).toContain('PHONE_SLACK_BOT_TOKEN');
      });

      then('the refusals match the snapshot, stdout and stderr apart', () => {
        expect(asStreamsSnapshot({ steps: [result.contactAsReach, result.keyUnknown] })).toMatchSnapshot();
      });
    });
  });

  given('[case25][a001] a clone claims to be human by env, with no tty', () => {
    when('[t0] it runs phone.auth gen, phone.auth del, and a slack grant, each with __I_AM_HUMAN=true', () => {
      const result = useThen('each is refused, and naught changes', async () => {
        const gen = await runAs({
          skill: 'phone.auth',
          args: `gen --reach ${WORKSPACE} --vault os.secure`,
          isHuman: true,
          isTty: false,
          stdin: `${TOKEN_ROTATED}\n`,
        });
        const del = await runAs({ skill: 'phone.auth', args: `del --reach ${WORKSPACE}`, isHuman: true, isTty: false });
        const grant = await runAs({
          skill: 'phone.contacts',
          args: `set --address ${CORAL}`,
          isHuman: true,
          isTty: false,
        });
        const auth = await runAs({ skill: 'phone.auth', args: `get --reach ${WORKSPACE}` });
        const contacts = await runAs({ skill: 'phone.contacts', args: 'get' });
        return { gen, del, grant, auth, contacts };
      });

      then('phone.auth gen is refused, exit 2, as no human at the terminal', () => {
        expect(result.gen.exitCode).toEqual(2);
        expect(result.gen.stderr).toContain('phone.auth gen needs a human at the terminal');
      });

      then('phone.auth del is refused, exit 2, as no human at the terminal', () => {
        expect(result.del.exitCode).toEqual(2);
        expect(result.del.stderr).toContain('phone.auth del needs a human at the terminal');
      });

      then('the slack grant is refused, exit 2', () => {
        expect(result.grant.exitCode).toEqual(2);
        expect(result.grant.stderr).toContain(`a seat can not grant itself ${CORAL}`);
      });

      then('the workspace auth stands, and coral is no contact', () => {
        expect(result.auth.stdout).toContain('PHONE_SLACK_BOT_TOKEN: set');
        expect(result.contacts.stdout).not.toContain('member=coral');
      });

      then('the refusals match the snapshot', () => {
        expect(asStepsSnapshot({ steps: [result.gen, result.del, result.grant] })).toMatchSnapshot();
      });
    });
  });

  given('[case11] a contact is dropped, then the auth is deleted', () => {
    when('[t0] the human drops bert, and the seat texts him', () => {
      const result = useThen('the send is refused as no contact', async () => {
        const dropped = await runAs({
          skill: 'phone.contacts',
          args: `del --address ${BERT}`,
          isHuman: true,
        });
        const postsBefore = getAllPosts().length;
        const sent = await runAs({ skill: 'phone.text', args: `set --into ${BERT} --what 'swell at eleven'` });
        return { dropped, sent, postsAfter: getAllPosts().length - postsBefore };
      });

      then('the drop is revoked, exit 0', () => {
        expect(result.dropped.exitCode).toEqual(0);
        expect(result.dropped.stdout).toContain(`revoked: ${BERT}`);
      });

      then('the next send is refused, exit 2, and posts no text', () => {
        expect(result.sent.exitCode).toEqual(2);
        expect(result.postsAfter).toEqual(0);
        expect([result.sent.stdout, result.sent.stderr].join('\n')).toContain('is not a contact');
      });

      then('the drop and the refusal match the snapshot', () => {
        expect(asStepsSnapshot({ steps: [result.dropped, result.sent] })).toMatchSnapshot();
      });
    });

    when('[t1] the human deletes the auth, and the seat texts a channel', () => {
      const result = useThen('the send is refused, and names gen', async () => {
        const removed = await runAs({
          skill: 'phone.auth',
          args: `del --reach ${WORKSPACE}`,
          isHuman: true,
        });
        const postsBefore = getAllPosts().length;
        const sent = await runAs({ skill: 'phone.text', args: `set --into ${RELEASES} --what 'v0.28.0 is out'` });
        return { removed, sent, postsAfter: getAllPosts().length - postsBefore };
      });

      then('the delete is done, exit 0', () => {
        expect(result.removed.exitCode).toEqual(0);
      });

      then('the next send is refused, exit 2, names gen, and posts no text', () => {
        expect(result.sent.exitCode).toEqual(2);
        expect(result.postsAfter).toEqual(0);
        expect([result.sent.stdout, result.sent.stderr].join('\n')).toContain(`rhx phone.auth gen --reach ${WORKSPACE}`);
      });

      then('the delete and the refusal match the snapshot', () => {
        expect(asStepsSnapshot({ steps: [result.removed, result.sent] })).toMatchSnapshot();
      });
    });
  });

  given('[case12] every run this suite made', () => {
    when('[t0] the files and the streams are read for the fake secrets', () => {
      const result = useThen('no secret was found', async () => {
        const files = [
          ...getAllFilesUnder({ dir: scene.repo.repoDir }),
          ...getAllFilesUnder({ dir: scene.keyrack.env.HOME! }),
        ];
        const isSecretIn = (text: string | Buffer) =>
          [TOKEN, TOKEN_APP, TOKEN_ROTATED, TOKEN_TIDEPOOL, ID_BERT, ID_BERT_NEW, ID_RELEASES, ID_MINA, ID_DRIFT, ID_REEF].some((secret) => text.includes(secret));
        return {
          filesWithSecret: files.filter((file) => isSecretIn(fs.readFileSync(file))),
          runsWithSecret: RUNS.filter((run) => isSecretIn(`${run.stdout}\n${run.stderr}`)).reduce<string[]>(
            (labels, run) => [...labels, run.label],
            [],
          ),
        };
      });

      then('no file under the repo or the home has the token or an id in plain', () => {
        expect(result.filesWithSecret).toEqual([]);
      });

      then('no output has the token or an id', () => {
        expect(result.runsWithSecret).toEqual([]);
      });
    });
  });
});

/**
 * .what = the api url of a loopback port that no server listens on
 * .why = a port a server just freed refuses the connect (ECONNREFUSED), as a slack that is down
 *        would; a low port such as 1 is refused by fetch itself, before any connect
 */
const getClosedLoopbackUrl = async (): Promise<string> => {
  const server = createServer();
  await new Promise<void>((settle) => server.listen(0, '127.0.0.1', () => settle()));
  const { port } = server.address() as AddressInfo;
  await new Promise<void>((settle) => server.close(() => settle()));
  return `http://127.0.0.1:${port}/api`;
};

/**
 * .what = polls a check until it is true or the time runs out
 */
const getUntil = async (input: { check: () => boolean; timeoutMs: number }): Promise<boolean> => {
  const deadline = Date.now() + input.timeoutMs;
  while (Date.now() < deadline) {
    if (input.check()) return true;
    await new Promise((done) => setTimeout(done, 200));
  }
  return input.check();
};

/**
 * .what = every regular file under a dir, links not followed
 */
const getAllFilesUnder = (input: { dir: string }): string[] =>
  fs.readdirSync(input.dir, { withFileTypes: true }).flatMap((entry) => {
    const at = path.join(input.dir, entry.name);
    if (entry.isSymbolicLink()) return [];
    if (entry.isDirectory()) return getAllFilesUnder({ dir: at });
    return entry.isFile() ? [at] : [];
  });
