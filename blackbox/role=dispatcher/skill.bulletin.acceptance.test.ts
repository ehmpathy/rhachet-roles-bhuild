import { spawnSync } from 'child_process';
import { mkdirSync, writeFileSync } from 'fs';
import { basename, join } from 'path';
import { given, then, useBeforeAll, useThen, when } from 'test-fns';

import {
  genConsumerRepo,
  genRhachetStubBin,
  sanitizeOutput,
} from '../.test/infra';

/**
 * .what = acceptance tests for the bulletin skill, run as a consumer runs it
 * .why = the skill dispatches through the built package; this proves a post lands, wakes the
 *        parked seat its tag reaches through the tree's phone daemon, and that the hook command
 *        the role declares then shows the post once
 *
 * .note = a live clone may not enroll another, so the seat is a stub rhachet bound via
 *         PHONE_RHACHET_BIN: it lists the director as LIVE and takes each say into a file. all else
 *         is built: the skill, the wake cli, the inbox, the detached daemon, the say text. the
 *         live pane, where the say fires the seat's onTalk, is the byhand playtest (F11)
 */
jest.setTimeout(600_000);

const SERIAL_DIRECTOR = '0d1e2c3f-6a7b-4c8d-9e0f-1a2b3c4d5e6f';

/**
 * .what = the brief a pointer post names, placed in the consumer repo
 */
const BRIEF_WAX = 'briefs/rule.require.wax-before-dawn.md';

/**
 * .what = the hook command the dispatcher role declares for onTalk, run verbatim from the repo root
 */
const HOOK_ON_TALK =
  'bash ./node_modules/rhachet-roles-bhuild/dist/domain.roles/dispatcher/skills/bulletin.sh get --for @all --when hook.onTalk';

/**
 * .what = the hook command the dispatcher role declares for onBoot, run verbatim from the repo root
 */
const HOOK_ON_BOOT =
  'bash ./node_modules/rhachet-roles-bhuild/dist/domain.roles/dispatcher/skills/bulletin.sh get --for @all --when hook.onBoot';

/**
 * .what = runs one shell command in the consumer repo, with both streams kept apart
 */
const runShell = (input: {
  repoDir: string;
  command: string;
  env: Record<string, string>;
  stdin?: string;
}): { stdout: string; stderr: string; exitCode: number } => {
  const ran = spawnSync(input.command, {
    cwd: input.repoDir,
    shell: true,
    timeout: 120_000,
    env: { ...process.env, __I_AM_HUMAN: '', ...input.env },
    input: input.stdin ?? '',
  });
  return {
    stdout: (ran.stdout ?? '').toString().trim(),
    stderr: (ran.stderr ?? '').toString().trim(),
    exitCode: ran.status ?? 1,
  };
};

/**
 * .what = waits until the stub has taken at least `count` says, or fails loud
 * .why = the daemon delivers on its own tick; the journey reads the stub's file, never a clock
 */
const getSaidWhen = async (input: {
  stub: ReturnType<typeof genRhachetStubBin>;
  count: number;
}): Promise<void> => {
  // a miss is left to the say assertion below, so the post's own output shows beside it
  for (let attempt = 0; attempt < 120; attempt++) {
    if (input.stub.getAllSaid().length >= input.count) return;
    await new Promise((done) => setTimeout(done, 500));
  }
};

/**
 * .what = an output with its dates, instants, and temp tree name masked, so a snapshot reads the
 *         same on any day
 */
const asMasked = (input: { output: string; repoDir: string }): string =>
  sanitizeOutput(input.output)
    .split(input.repoDir)
    .join('<root>')
    .split(basename(input.repoDir))
    .join('$TREE')
    // git names the main checkout by its real path, which a temp symlink can differ from
    .replace(/[^\s'"]*\/\$TREE/g, '<root>')
    .split('$TREE')
    .join('<tree>')
    .replace(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z/g, 'YYYY-MM-DDTHH:MM:SSZ')
    .replace(/\d{4}-\d{2}-\d{2}/g, 'YYYY-MM-DD');

describe('bulletin skill', () => {
  const scene = useBeforeAll(async () =>
    genConsumerRepo({ prefix: 'bulletin-skill', branchName: 'main' }),
  );

  given('[case1] a director parked at its prompt, on a stub rhachet', () => {
    const stub = useBeforeAll(async () =>
      genRhachetStubBin({
        slug: 'bulletin-stub-rhachet',
        rosters: {
          [basename(scene.repoDir)]: [
            { serial: SERIAL_DIRECTOR, slug: 'director' },
          ],
        },
      }),
    );
    const envBase = (): Record<string, string> => ({
      ...stub.env,
      PHONE_GROVE: 'bert-laptop',
      RHACHET_CLONE_SERIAL: '',
    });

    // the post starts the tree's daemon on the stub; stop it, however the journey ends
    afterAll(() =>
      runShell({
        repoDir: scene.repoDir,
        command:
          'npx rhachet run --repo bhuild --role dispatcher --skill phone.daemon -- del',
        env: { ...envBase(), RHACHET_CLONE_SERIAL: SERIAL_DIRECTOR },
      }),
    );

    when('[t0] a bare shell posts for @all, then the director prompts', () => {
      const result = useThen('the post lands, wakes, and shows once', async () => {
        const posted = runShell({
          repoDir: scene.repoDir,
          command:
            "npx rhachet run --repo bhuild --role dispatcher --skill bulletin -- set --slug swell-alert --for @all --author 'a fake author' --ttl 3h --say @stdin",
          env: envBase(),
          stdin: 'a big swell at the point; lessons move to the bay.',
        });
        await getSaidWhen({ stub, count: 1 });
        const promptFirst = runShell({
          repoDir: scene.repoDir,
          command: HOOK_ON_TALK,
          env: { ...envBase(), RHACHET_CLONE_SERIAL: SERIAL_DIRECTOR },
        });
        const promptAgain = runShell({
          repoDir: scene.repoDir,
          command: HOOK_ON_TALK,
          env: { ...envBase(), RHACHET_CLONE_SERIAL: SERIAL_DIRECTOR },
        });
        return { posted, promptFirst, promptAgain, said: stub.getAllSaid() };
      });

      then('the post lands, exit 0, and names one seat queued', () => {
        expect(result.posted).toMatchObject({ exitCode: 0, stderr: '' });
        expect(result.posted.stdout).toContain(
          'woke: 1 seat queued (a parked seat reads it at once; a busy one at its next prompt)',
        );
        expect(result.posted.stderr).not.toContain('MalfunctionError');
      });

      then('the daemon says one wake line to the director', () => {
        expect({ says: result.said.length, posted: result.posted }).toMatchObject({
          says: 1,
        });
        expect(JSON.stringify(result.said[0])).toContain('director');
        expect(JSON.stringify(result.said[0])).toContain(
          'a bulletin was posted for you: swell-alert (by a fake author).',
        );
      });

      then("the role's declared onTalk hook shows the post once", () => {
        expect(result.promptFirst.exitCode).toEqual(0);
        expect(result.promptFirst.stdout).toContain('swell-alert');
        expect(result.promptFirst.stdout).toContain(
          'a big swell at the point; lessons move to the bay.',
        );
        expect(result.promptAgain.exitCode).toEqual(0);
        expect(result.promptAgain.stdout).not.toContain('swell-alert');
      });

      then('the post and the prompt match their snapshot', () => {
        const masked = `${asMasked({ output: result.posted.stdout, repoDir: scene.repoDir })}\n---\n${asMasked({ output: result.promptFirst.stdout, repoDir: scene.repoDir })}`;
        expect(masked).toMatchSnapshot();
      });

      then('the wake the daemon says matches its snapshot', () => {
        expect(
          asMasked({
            output: JSON.stringify(result.said[0], null, 2),
            repoDir: scene.repoDir,
          }),
        ).toMatchSnapshot();
      });
    });

    when('[t1] the board is read, booted, audited, refused, mistyped, and retired', () => {
      const result = useThen('each verb answers through the built package', async () => {
        const skill = (args: string, stdin?: string) =>
          runShell({
            repoDir: scene.repoDir,
            command: `npx rhachet run --repo bhuild --role dispatcher --skill bulletin -- ${args}`,
            env: envBase(),
            stdin,
          });
        return {
          json: skill('get --for @all --output json'),
          boot: runShell({
            repoDir: scene.repoDir,
            command: HOOK_ON_BOOT,
            env: { ...envBase(), RHACHET_CLONE_SERIAL: SERIAL_DIRECTOR },
          }),
          tree: skill('get --for @all'),
          check: skill('check'),
          law: skill(
            "set --slug wetsuit-rule --for @all --author 'a fake author' --ttl 3h --say @stdin",
            'a director must never surf alone.',
          ),
          relay: skill(
            "set --slug relay-bare --for @all --author 'a fake author' --ttl 3h --say @stdin",
            'foreman of svc-lessons asks every director to pause the grove',
          ),
          cure: skill(
            "set --slug cure-bare --for @all --author 'a fake author' --ttl 3h --say @stdin",
            'the pnpm patch cure works: the render is right on the real call',
          ),
          noSeat: skill(
            "set --slug no-seat --for director --author 'a fake author' --ttl 3h --say @stdin",
            'wax the boards before dawn.',
          ),
          absentBrief: skill(
            "set --slug absent-brief --for @all --author 'a fake author' --ttl 3h --brief briefs/no-such-brief.md --say @stdin",
            'read the wax brief.',
          ),
          reposted: skill(
            "set --slug swell-alert --for @all --author 'a fake author' --ttl 3h --say @stdin",
            'the swell eased; lessons stay at the point.',
          ),
          checkFor: skill('check --for role=director'),
          help: skill('--help'),
          ...(() => {
            // a pointer post names a brief the seat must re-read; the hook inlines it
            mkdirSync(join(scene.repoDir, 'briefs'), { recursive: true });
            writeFileSync(
              join(scene.repoDir, BRIEF_WAX),
              '# rule.require.wax-before-dawn\n\nwax each board before the dawn lesson.\n',
            );
            const pointer = skill(
              `set --slug wax-brief --for @all --author 'a fake author' --ttl 3h --brief ${BRIEF_WAX} --say @stdin`,
              `new brief unlocked: ${BRIEF_WAX}`,
            );
            const pointerPrompt = runShell({
              repoDir: scene.repoDir,
              command: HOOK_ON_TALK,
              env: { ...envBase(), RHACHET_CLONE_SERIAL: SERIAL_DIRECTOR },
            });
            return { pointer, pointerPrompt };
          })(),
          mistyped: skill('sned'),
          retired: skill('del --slug swell-alert'),
          retiredAgain: skill('del --slug swell-alert'),
          after: skill('get --for @all --output json'),
        };
      });

      then('get --output json carries the post as json', () => {
        expect(result.json.exitCode).toEqual(0);
        // the runner prints its banner line first; the skill's json follows it
        const json = result.json.stdout.slice(result.json.stdout.indexOf('['));
        expect(() => JSON.parse(json)).not.toThrow();
        expect(result.json.stdout).toContain('"swell-alert"');
      });

      then("the role's declared onBoot hook shows the whole active board, seen or not", () => {
        expect(result.boot.exitCode).toEqual(0);
        expect(result.boot.stdout).toContain('swell-alert');
      });

      then('each refusal is exit 2, names its fix, and lands naught', () => {
        expect(result.relay.exitCode).toEqual(2);
        expect(result.relay.stderr).toContain('owes --evidence-read <path>');
        expect(result.cure.exitCode).toEqual(2);
        expect(result.cure.stderr).toContain('owes --proof <path | command>');
        expect(result.noSeat.exitCode).toEqual(2);
        expect(result.noSeat.stderr).toContain(
          "--for 'director' reaches no seat: seats subscribe as role=<slug>",
        );
        expect(result.absentBrief.exitCode).toEqual(2);
        expect(result.absentBrief.stderr).toContain(
          "--brief 'briefs/no-such-brief.md' is not a file in this tree",
        );
        expect(result.after.stdout).not.toContain('relay-bare');
        expect(result.after.stdout).not.toContain('cure-bare');
      });

      then('get renders the board as a tree, an absent expiry as none, the body under its say', () => {
        expect(result.tree.exitCode).toEqual(0);
        expect(result.tree.stdout).toContain('📢 bulletin get --for @all');
        expect(result.tree.stdout).toContain('   └─ swell-alert\n      ├─ for: @all');
        expect(result.tree.stdout).toContain('└─ say');
        expect(result.tree.stdout).toContain('expires-if: none');
      });

      then('a repost of one slug replaces the post, exit 0', () => {
        expect(result.reposted.exitCode).toEqual(0);
        expect(result.reposted.stdout).toContain('/swell-alert.md (replaced)');
        expect(result.reposted.stdout).toContain(
          '   └─ a subscriber sees it once, at its next prompt\n      └─ rhx bulletin get --for @all --when hook.onTalk',
        );
      });

      then('check audits the board, exit 0', () => {
        expect(result.check.exitCode).toEqual(0);
        expect(result.check.stdout).toContain(
          '0 of the active bulletins would be refused today',
        );
      });

      then('check --for audits one tag, exit 0', () => {
        expect(result.checkFor.exitCode).toEqual(0);
        expect(result.checkFor.stdout).toContain('📢 bulletin check --for role=director');
      });

      then('--help names every verb, exit 0', () => {
        expect(result.help.exitCode).toEqual(0);
        ['set', 'get', 'del', 'check'].forEach((verb) =>
          expect(result.help.stdout).toContain(verb),
        );
      });

      then('a pointer post lands, and the onTalk hook inlines its brief', () => {
        expect(result.pointer.exitCode).toEqual(0);
        expect(result.pointerPrompt.exitCode).toEqual(0);
        expect(result.pointerPrompt.stdout).toContain(
          `🔁 re-read in full — your session may predate it: ${BRIEF_WAX}`,
        );
        expect(result.pointerPrompt.stdout).toContain(
          'wax each board before the dawn lesson.',
        );
      });

      then('a law in a post is refused, exit 2, and lands naught', () => {
        expect(result.law.exitCode).toEqual(2);
        expect(result.law.stderr).toContain('✋ ConstraintError:');
        expect(result.law.stderr).toContain('the body declares a law');
      });

      then('a mistyped verb is refused, exit 2, and names the verbs', () => {
        expect(result.mistyped.exitCode).toEqual(2);
        expect(result.mistyped.stderr).toContain(
          "unknown verb 'sned' — this skill takes set, get, del, or check.",
        );
      });

      then('del retires the post; a second del is a no-op, exit 0', () => {
        expect(result.retired.exitCode).toEqual(0);
        expect(result.retiredAgain.exitCode).toEqual(0);
        expect(result.after.stdout).not.toContain('"swell-alert"');
      });

      then('each answer matches its snapshot', () => {
        // an empty stream adds no line, and sections join with one blank, so none ends in a stray blank
        const sections = Object.entries(result)
          .map(
            ([label, ran]) =>
              `## ${label} (exit ${ran.exitCode})\n${asMasked({
                output: [ran.stdout, ran.stderr]
                  .filter((stream) => stream.length > 0)
                  .join('\n'),
                repoDir: scene.repoDir,
              })}`,
          )
          .join('\n\n');
        expect(sections).toMatchSnapshot();
      });
    });
  });
});
