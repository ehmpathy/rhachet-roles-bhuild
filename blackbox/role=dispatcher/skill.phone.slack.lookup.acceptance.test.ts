import { spawn } from 'child_process';
import fs from 'fs';
import path, { basename } from 'path';
import { genTempDir, given, then, useBeforeAll, useThen, when } from 'test-fns';

import { asPtyCommand } from '../.test/infra/asPtyCommand';
import {
  genConsumerRepo,
  genKeyrackHome,
  genRhachetStubBin,
  genSlackLoopback,
  sanitizeOutput,
} from '../.test/infra';

/**
 * .what = acceptance journeys of a lookup of a slack workspace's members and channels, as a consumer runs them
 * .why = proves the lookup end to end through the built package: who may look (a human, a clone whose
 *        meter is allowed, never a clone under a blocked meter), what it lists, how a search narrows
 *        it, how each refusal names its fix, and that the token and the names reach no file
 *
 * .note = the same stand-ins as `skill.phone.slack.acceptance`: a stub rhachet lists the seat's clone,
 *         a loopback slack answers on PHONE_SLACK_API_URL, and a real keyrack under a temp HOME has
 *         only the fake token these journeys set
 */
jest.setTimeout(600_000);

const SERIAL_MECHANIC = '20fa7ac9-4dfc-4cbc-be9f-7685b5672a14';
const WORKSPACE = 'phone://slack=sandpine';
const TIDEPOOL = 'phone://slack=tidepool';

// a fake of the real shape, never a live value
const TOKEN = 'fake-slack-bot-token-lookup';

interface Ran {
  label: string;
  stdout: string;
  stderr: string;
  exitCode: number;
}

/**
 * .what = the four-line node notice the temp consumer repo's typeless rhachet.use.ts prints in each child
 * .why = a fixture artifact of genConsumerRepo, not phone output
 */
const FIXTURE_NODE_NOTICE = /\(node:\d+\) \[MODULE_TYPELESS_PACKAGE_JSON\][^\n]*(\n[^\n]*){3}\n?/g;

/**
 * .what = the streams of a set of steps, each step's stdout and stderr apart, as one snapshot body
 */
const asStreamsSnapshot = (input: { steps: Ran[] }): string =>
  Array.from(input.steps, (step) =>
    [
      `$ ${step.label} (exit ${step.exitCode})`,
      '--- stdout',
      sanitizeOutput(step.stdout).replace(FIXTURE_NODE_NOTICE, ''),
      '--- stderr',
      sanitizeOutput(step.stderr).replace(FIXTURE_NODE_NOTICE, ''),
    ].join('\n'),
  ).join('\n\n=====\n\n');

const asMember = (input: {
  id: string;
  name: string;
  realName: string;
  displayName?: string;
  isBot?: boolean;
  isDeleted?: boolean;
}) => ({
  id: input.id,
  name: input.name,
  real_name: input.realName,
  deleted: input.isDeleted ?? false,
  is_bot: input.isBot ?? false,
  profile: { display_name: input.displayName ?? '' },
});

// a roster of the demo workspace: two people, a deactivated one, and a bot
const MEMBERS = [
  asMember({ id: 'U0FAKEBERT1', name: 'bert', realName: 'Bert Rivers', displayName: 'Bertie' }),
  asMember({ id: 'U0FAKEMINA1', name: 'mina', realName: 'Mina Reef' }),
  asMember({ id: 'U0FAKETIDE1', name: 'tidepool', realName: 'Tide Pool', isDeleted: true }),
  asMember({ id: 'U0FAKEDRFT1', name: 'driftwood', realName: 'Drift Wood', isBot: true }),
];

const CHANNELS = [
  {
    id: 'C0FAKERELS1',
    name: 'releases',
    is_member: true,
    num_members: 12,
    topic: { value: 'ship notes' },
    purpose: { value: '' },
  },
  {
    id: 'C0FAKELSNS1',
    name: 'lessons',
    is_member: false,
    num_members: 4,
    topic: { value: '' },
    purpose: { value: 'the lesson board' },
  },
];

describe('phone skills, a lookup of a slack workspace', () => {
  const scene = useBeforeAll(async () => {
    const repo = genConsumerRepo({ prefix: 'phone-slack-lookup' });
    const stub = genRhachetStubBin({
      slug: 'phone-slack-lookup-stub',
      rosters: {
        [basename(repo.repoDir)]: [{ serial: SERIAL_MECHANIC, slug: 'mechanic' }],
      },
    });
    const keyrack = genKeyrackHome({ slug: 'phone-slack-lookup-home', repoDir: repo.repoDir });
    const slack = await genSlackLoopback();
    const env = {
      ...stub.env,
      ...keyrack.env,
      PHONE_GROVE: 'bert-laptop',
      PHONE_SLACK_API_URL: slack.apiUrl,
      RHACHET_CLONE_SERIAL: SERIAL_MECHANIC,
    };
    const ptyDir = genTempDir({ slug: 'phone-slack-lookup-pty' });
    return { repo, stub, keyrack, slack, env, ptyDir };
  });

  /**
   * .what = runs a phone skill in the seat's tree, as the seat, or as a human at its pane, and awaits its exit
   * .why = async, never spawnSync: the loopback slack answers from this process, so a sync spawn
   *        would block the very event loop the child's call waits on
   */
  const runAs = async (input: {
    skill: string;
    args: string;
    isHuman?: boolean;
    stdin?: string;
  }): Promise<Ran> => {
    // a human's run gets a real tty on stdin, as at a pane: the human-only acts gate on it
    const line = `npx rhachet run --repo bhuild --role dispatcher --skill ${input.skill} -- ${input.args}`;
    const stderrPath = input.isHuman ? path.join(scene.ptyDir, `run.${input.skill}.${Date.now()}.stderr`) : null;
    const spawned = stderrPath ? asPtyCommand({ line, stderrPath }) : { command: 'sh', args: ['-c', line] };
    const child = spawn(spawned.command, spawned.args, {
      cwd: scene.repo.repoDir,
      env: { ...process.env, ...scene.env, __I_AM_HUMAN: input.isHuman ? 'true' : '' },
    });
    const chunks = { stdout: [] as Buffer[], stderr: [] as Buffer[] };
    child.stdout.on('data', (chunk: Buffer) => chunks.stdout.push(chunk));
    child.stderr.on('data', (chunk: Buffer) => chunks.stderr.push(chunk));
    child.stdin.end(input.stdin ?? '');
    const timer = setTimeout(() => child.kill('SIGKILL'), 90000);
    const exitCode = await new Promise<number>((done) => child.once('close', (code) => done(code ?? 1)));
    clearTimeout(timer);
    // a pty run writes its stderr to a file, and ends each stdout line with \r\n
    const stderr = stderrPath ? fs.readFileSync(stderrPath, 'utf8') : Buffer.concat(chunks.stderr).toString();
    return {
      label: `${input.skill} ${input.args}`,
      stdout: Buffer.concat(chunks.stdout).toString().replace(/\r/g, '').trim(),
      stderr: stderr.trim(),
      exitCode,
    };
  };

  /**
   * .what = the list calls the loopback slack took since a count, with the token and the form each carried
   */
  const getAllListCalls = (input: { since: number }) =>
    scene.slack
      .getAllCalls()
      .slice(input.since)
      .filter((call) => call.method === 'users.list' || call.method === 'conversations.list');

  // the journey starts a grove daemon and a keyrack daemon; stop both, then the loopback
  afterAll(async () => {
    await runAs({ skill: 'phone.daemon', args: 'del' });
    scene.keyrack.prune();
    await scene.slack.stop();
  });

  given('[case1] a human sets up the workspace, and a clone is under an unset meter', () => {
    when('[t0] the token is set, then a clone and a human look up the members', () => {
      const result = useThen('the clone is refused and the human is served', async () => {
        // the human pastes the bot token at keyrack's prompt. the lookup reads that token alone, so it
        // stands whether or not gen goes on to ask for a key the lookup does not use (the app token)
        await runAs({
          skill: 'phone.auth',
          args: `gen --reach ${WORKSPACE} --vault os.secure`,
          isHuman: true,
          stdin: `${TOKEN}\n`,
        });
        scene.slack.setAnswers({
          method: 'users.list',
          answers: [{ kind: 'json', body: { ok: true, members: MEMBERS, response_metadata: { next_cursor: '' } } }],
        });
        const callsBefore = scene.slack.getAllCalls().length;
        const byClone = await runAs({ skill: 'phone.contacts', args: `get --reach ${WORKSPACE} --members` });
        const callsOfClone = getAllListCalls({ since: callsBefore });
        const byHuman = await runAs({
          skill: 'phone.contacts',
          args: `get --reach ${WORKSPACE} --members`,
          isHuman: true,
        });
        return { byClone, callsOfClone, byHuman, callsOfHuman: getAllListCalls({ since: callsBefore }) };
      });

      then('a clone under an unset meter is refused, exit 2, with the fix named', () => {
        expect(result.byClone.exitCode).toEqual(2);
        expect(result.byClone.stderr).toContain('phone.contacts.uses = blocked (default)');
        expect(result.byClone.stderr).toContain('rhx phone.contacts.uses allow');
      });

      then('the refused clone sees no name, and slack is not asked', () => {
        expect(result.byClone.stdout).not.toContain('bert');
        expect(result.byClone.stderr).not.toContain('bert');
        expect(result.callsOfClone).toEqual([]);
      });

      then('a human lists the real members, with no deactivated one and no bot', () => {
        expect(result.byHuman.exitCode).toEqual(0);
        expect(result.byHuman.stdout).toContain('bert · Bert Rivers · U0FAKEBERT1');
        expect(result.byHuman.stdout).toContain('mina · Mina Reef · U0FAKEMINA1');
        expect(result.byHuman.stdout).not.toContain('tidepool');
        expect(result.byHuman.stdout).not.toContain('driftwood');
      });

      then('each line ends with the command that adds it', () => {
        expect(result.byHuman.stdout).toContain(
          'rhx phone.contacts set --address phone://slack=sandpine/member=bert --for @:<clone>',
        );
      });

      then('the token rode in the header of the call, which was a form of limit 200', () => {
        const call = result.callsOfHuman[0]!;
        expect(call.token).toEqual(TOKEN);
        expect(call.body).toEqual({ limit: '200' });
        expect(result.byHuman.stdout).not.toContain(TOKEN);
        expect(result.byHuman.stderr).not.toContain(TOKEN);
      });

      then('the steps match the snapshot', () => {
        expect(asStreamsSnapshot({ steps: [result.byClone, result.byHuman] })).toMatchSnapshot();
      });
    });

    when('[t1] a search finds one member, then none', () => {
      const result = useThen('the hit lists one, the miss is an empty line', async () => {
        const roster = {
          kind: 'json' as const,
          body: { ok: true, members: MEMBERS, response_metadata: { next_cursor: '' } },
        };
        scene.slack.setAnswers({ method: 'users.list', answers: [roster, roster, roster] });
        const hit = await runAs({
          skill: 'phone.contacts',
          args: `get --reach ${WORKSPACE} --members --search RIVERS`,
          isHuman: true,
        });
        const byDisplay = await runAs({
          skill: 'phone.contacts',
          args: `get --reach ${WORKSPACE} --members --search bertie`,
          isHuman: true,
        });
        const miss = await runAs({
          skill: 'phone.contacts',
          args: `get --reach ${WORKSPACE} --members --search zed`,
          isHuman: true,
        });
        return { hit, byDisplay, miss };
      });

      then('a hit on the real name, in another case, lists the one member', () => {
        expect(result.hit.exitCode).toEqual(0);
        expect(result.hit.stdout).toContain("members: 1 of 2 match 'RIVERS'");
        expect(result.hit.stdout).toContain('bert · Bert Rivers');
        expect(result.hit.stdout).not.toContain('mina');
      });

      then('a hit on the display name alone finds him too', () => {
        expect(result.byDisplay.exitCode).toEqual(0);
        expect(result.byDisplay.stdout).toContain('bert · Bert Rivers');
      });

      then('a miss is an empty-result line, exit 0, never an error', () => {
        expect(result.miss.exitCode).toEqual(0);
        expect(result.miss.stdout).toContain("(none) no member matches 'zed'");
        expect(result.miss.stderr).toEqual('');
      });

      then('the steps match the snapshot', () => {
        expect(asStreamsSnapshot({ steps: [result.hit, result.miss] })).toMatchSnapshot();
      });
    });
  });

  given('[case2] a clone whose meter a human lifts', () => {
    when('[t0] the clone looks up the channels, before and after the lift', () => {
      const result = useThen('the clone is refused, then served', async () => {
        scene.slack.setAnswers({
          method: 'conversations.list',
          answers: [{ kind: 'json', body: { ok: true, channels: CHANNELS, response_metadata: { next_cursor: '' } } }],
        });
        const before = await runAs({ skill: 'phone.contacts', args: `get --reach ${WORKSPACE} --channels` });
        const lift = await runAs({ skill: 'phone.contacts.uses', args: 'allow', isHuman: true });
        const after = await runAs({ skill: 'phone.contacts', args: `get --reach ${WORKSPACE} --channels` });
        return { before, lift, after };
      });

      then('the clone is refused while the meter is unset', () => {
        expect(result.before.exitCode).toEqual(2);
      });

      then('a human lifts the meter', () => {
        expect(result.lift.exitCode).toEqual(0);
      });

      then('the clone then lists the channels, an app-not-in one marked', () => {
        expect(result.after.exitCode).toEqual(0);
        expect(result.after.stdout).toContain(
          '#lessons · the lesson board · C0FAKELSNS1 · 4 members · app is not in it: invite it before a send',
        );
        expect(result.after.stdout).toContain('#releases · ship notes · C0FAKERELS1 · 12 members · app is in it');
        expect(result.after.stdout).toContain('/invite @bhuild phone');
      });

      then('each line ends with the channel add command', () => {
        expect(result.after.stdout).toContain(
          'rhx phone.contacts set --address phone://slack=sandpine/channel=releases --for @:<clone>',
        );
      });

      then('the steps match the snapshot', () => {
        expect(asStreamsSnapshot({ steps: [result.before, result.after] })).toMatchSnapshot();
      });
    });

    when('[t1] a channels search hits a purpose, as a clone under an allowed meter', () => {
      const result = useThen('it lists the one channel', async () => {
        scene.slack.setAnswers({
          method: 'conversations.list',
          answers: [{ kind: 'json', body: { ok: true, channels: CHANNELS, response_metadata: { next_cursor: '' } } }],
        });
        const callsBefore = scene.slack.getAllCalls().length;
        const hit = await runAs({
          skill: 'phone.contacts',
          args: `get --reach ${WORKSPACE} --channels --search "lesson board"`,
        });
        return { hit, calls: getAllListCalls({ since: callsBefore }) };
      });

      then('it lists lessons alone', () => {
        expect(result.hit.exitCode).toEqual(0);
        expect(result.hit.stdout).toContain("channels: 1 of 2 match 'lesson board'");
        expect(result.hit.stdout).toContain('#lessons');
        expect(result.hit.stdout).not.toContain('#releases');
      });

      then('the call asks for public channels, archived left out', () => {
        expect(result.calls[0]!.body).toEqual({
          types: 'public_channel',
          exclude_archived: 'true',
          limit: '200',
        });
      });

      then('the steps match the snapshot', () => {
        expect(asStreamsSnapshot({ steps: [result.hit] })).toMatchSnapshot();
      });
    });
  });

  given('[case3] a roster of two pages', () => {
    when('[t0] the members are listed', () => {
      const result = useThen('both pages are read', async () => {
        scene.slack.setAnswers({
          method: 'users.list',
          answers: [
            { kind: 'json', body: { ok: true, members: [MEMBERS[0]], response_metadata: { next_cursor: 'dXNlcjpVMDYx' } } },
            { kind: 'json', body: { ok: true, members: [MEMBERS[1]], response_metadata: { next_cursor: '' } } },
          ],
        });
        const callsBefore = scene.slack.getAllCalls().length;
        const listed = await runAs({
          skill: 'phone.contacts',
          args: `get --reach ${WORKSPACE} --members`,
          isHuman: true,
        });
        return { listed, calls: getAllListCalls({ since: callsBefore }) };
      });

      then('the members of both pages are listed', () => {
        expect(result.listed.exitCode).toEqual(0);
        expect(result.listed.stdout).toContain('members: 2');
        expect(result.listed.stdout).toContain('bert');
        expect(result.listed.stdout).toContain('mina');
      });

      then('the second call carries the cursor of the first', () => {
        expect(result.calls).toHaveLength(2);
        expect(result.calls[0]!.body.cursor).toBeUndefined();
        expect(result.calls[1]!.body.cursor).toEqual('dXNlcjpVMDYx');
      });

      then('the steps match the snapshot', () => {
        expect(asStreamsSnapshot({ steps: [result.listed] })).toMatchSnapshot();
      });
    });
  });

  given('[case4] a workspace with no token, and an app that lacks a scope', () => {
    when('[t0] a human looks up a workspace whose token was never set', () => {
      const result = useThen('it is refused with the gen line', async () => {
        const callsBefore = scene.slack.getAllCalls().length;
        const absent = await runAs({
          skill: 'phone.contacts',
          args: `get --reach ${TIDEPOOL} --members`,
          isHuman: true,
        });
        return { absent, calls: getAllListCalls({ since: callsBefore }) };
      });

      then('it is refused, exit 2, with the phone.auth gen line', () => {
        expect(result.absent.exitCode).toEqual(2);
        expect(result.absent.stderr).toContain('no slack token for phone://slack=tidepool');
        expect(result.absent.stderr).toContain('rhx phone.auth gen --reach phone://slack=tidepool --vault <vault>');
      });

      then('slack is not asked', () => {
        expect(result.calls).toEqual([]);
      });

      then('the steps match the snapshot', () => {
        expect(asStreamsSnapshot({ steps: [result.absent] })).toMatchSnapshot();
      });
    });

    when('[t1] slack answers missing_scope, for the members and for the channels', () => {
      const result = useThen('each refusal names its scope', async () => {
        scene.slack.setAnswers({
          method: 'users.list',
          answers: [{ kind: 'json', body: { ok: false, error: 'missing_scope' } }],
        });
        scene.slack.setAnswers({
          method: 'conversations.list',
          answers: [{ kind: 'json', body: { ok: false, error: 'missing_scope' } }],
        });
        const members = await runAs({
          skill: 'phone.contacts',
          args: `get --reach ${WORKSPACE} --members`,
          isHuman: true,
        });
        const channels = await runAs({
          skill: 'phone.contacts',
          args: `get --reach ${WORKSPACE} --channels`,
          isHuman: true,
        });
        return { members, channels };
      });

      then('the members refusal names users:read and the reinstall', () => {
        expect(result.members.exitCode).toEqual(2);
        expect(result.members.stderr).toContain('add users:read under oauth & permissions, then reinstall the app');
      });

      then('the channels refusal names channels:read', () => {
        expect(result.channels.exitCode).toEqual(2);
        expect(result.channels.stderr).toContain('add channels:read');
      });

      then('no refusal carries the token', () => {
        expect(result.members.stderr).not.toContain(TOKEN);
        expect(result.channels.stderr).not.toContain(TOKEN);
      });

      then('the steps match the snapshot', () => {
        expect(asStreamsSnapshot({ steps: [result.members, result.channels] })).toMatchSnapshot();
      });
    });
  });

  given('[case5] the flags are misused, and the plain read stays as it was', () => {
    when('[t0] both lists are asked, a search stands alone, and no flag is given', () => {
      const result = useThen('each is answered', async () => {
        const both = await runAs({
          skill: 'phone.contacts',
          args: `get --reach ${WORKSPACE} --members --channels`,
          isHuman: true,
        });
        const searchAlone = await runAs({
          skill: 'phone.contacts',
          args: `get --reach ${WORKSPACE} --search bert`,
          isHuman: true,
        });
        const noReach = await runAs({ skill: 'phone.contacts', args: 'get --members', isHuman: true });
        const plain = await runAs({ skill: 'phone.contacts', args: 'get' });
        return { both, searchAlone, noReach, plain };
      });

      then('both lists are refused as exclusive, exit 2', () => {
        expect(result.both.exitCode).toEqual(2);
        expect(result.both.stderr).toContain('--members and --channels are exclusive');
      });

      then('a search with no list is refused, exit 2', () => {
        expect(result.searchAlone.exitCode).toEqual(2);
        expect(result.searchAlone.stderr).toContain('--search needs --members or --channels');
      });

      then('a list with no reach is refused, exit 2', () => {
        expect(result.noReach.exitCode).toEqual(2);
        expect(result.noReach.stderr).toContain('phone.contacts get needs --reach');
      });

      then('a get with no lookup flag is the contacts read it was', () => {
        expect(result.plain.exitCode).toEqual(0);
        expect(result.plain.stdout).toContain('own tree');
      });

      then('the three refusals match the snapshot', () => {
        expect(
          asStreamsSnapshot({ steps: [result.both, result.searchAlone, result.noReach] }),
        ).toMatchSnapshot();
      });
    });
  });
});
