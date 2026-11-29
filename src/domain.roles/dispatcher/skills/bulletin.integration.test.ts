/**
 * .what = bulletin set | get | del | check, --ttl, the onTalk and onBoot subscriber forms with
 *         their seen mark, the rhx arg order, the law / relay / cure refusals, and the wake call
 * .why  = an order sent to a clone is not durable; a bulletin on disk is. the clamps here are the
 *         contract a subscriber leans on: an expired one is hidden, a repeat set replaces, the hook
 *         form shows a post once per seat, prints naught when there is naught new, and never exits
 *         2 (that would block the turn it rides on)
 * .note = every clock here is computed at run time from today, so no time of day is written into
 *         this file or its snapshot
 */
import { spawnSync } from 'child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { given, then, useBeforeAll, when } from 'test-fns';

import { getOnePhoneWakeSeenMark } from '@src/domain.operations/phone/wake/getOnePhoneWakeSeenMark';
import { isPhoneWakeMoot } from '@src/domain.operations/phone/wake/isPhoneWakeMoot';

import { ROLE_DISPATCHER } from '../getDispatcherRole';

const SKILL = join(__dirname, 'bulletin.sh');

// the base clock: today, at noon utc. every other instant is an offset from it
const BASE_MS = (() => {
  const d = new Date();
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 12);
})();
const atMs = (input: { ms: number }): string =>
  new Date(input.ms).toISOString().replace(/\.\d{3}Z$/, 'Z');
const at = (input: { minutes: number }): string =>
  atMs({ ms: BASE_MS + input.minutes * 60_000 });
const dayOf = (input: { days: number }): string =>
  at({ minutes: input.days * 24 * 60 }).slice(0, 10);
const NOW = at({ minutes: 0 });
const TODAY = dayOf({ days: 0 });
const YESTERDAY = dayOf({ days: -1 });
const NEXT_MONTH = dayOf({ days: 30 });

// a snapshot must read the same on any day: mask every date and every instant
const asMasked = (text: string): string =>
  text
    .replace(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z/g, 'YYYY-MM-DDTHH:MM:SSZ')
    .replace(/\d{4}-\d{2}-\d{2}/g, 'YYYY-MM-DD');

const asSlugs = (items: { slug: string }[]): string[] =>
  Array.from(items, (item) => item.slug);

const dirsTemp: string[] = [];

/**
 * a scene is one temp dir with the board AND the seat's cwd: the seen mark lands under
 * <cwd>/.agent/.bulletin, so no test touches the real tree.
 */
const genScene = (): { root: string; board: string } => {
  const root = mkdtempSync(join(tmpdir(), 'bulletin-test-'));
  dirsTemp.push(root);
  return { root, board: join(root, 'bulletins') };
};

const run = (input: {
  scene: { root: string; board: string | null };
  args: string[];
  stdin?: string;
  now?: string;
  env?: Record<string, string>;
}) => {
  // the seat's serial is cleared, so the mark falls back to the tag key unless a test names one
  const { RHACHET_CLONE_SERIAL: _serial, ...envBase } = process.env;
  const result = spawnSync('bash', [SKILL, ...input.args], {
    encoding: 'utf8',
    input: input.stdin ?? '',
    cwd: input.scene.root,
    env: {
      ...envBase,
      ...(input.scene.board ? { BULLETIN_DIR: input.scene.board } : {}),
      BULLETIN_NOW: input.now ?? NOW,
      BULLETIN_WAKE: 'off',
      ...input.env,
    },
  });
  return {
    stdout: result.stdout,
    stderr: result.stderr,
    exit: result.status ?? -1,
  };
};

const HOOK = ['get', '--for', 'role=director', '--when', 'hook.onTalk'];

describe('bulletin', () => {
  afterAll(() => {
    for (const dir of dirsTemp) rmSync(dir, { recursive: true, force: true });
  });

  given('[case1] an empty board', () => {
    const scene = useBeforeAll(async () => genScene());

    when('[t0] get runs', () => {
      const result = useBeforeAll(async () =>
        run({ scene, args: ['get', '--for', 'role=director'] }),
      );
      then('it says naught is posted', () => {
        expect(result.exit).toEqual(0);
        expect(result.stdout).toContain('naught posted for role=director');
      });
    });

    when('[t1] the hook form runs', () => {
      const result = useBeforeAll(async () => run({ scene, args: HOOK }));
      then('it prints naught and exits 0', () => {
        expect(result.stdout).toEqual('');
        expect(result.exit).toEqual(0);
      });
      then('it leaves no seen mark (there was naught to record)', () => {
        expect(existsSync(join(scene.root, '.agent', '.bulletin'))).toEqual(
          false,
        );
      });
    });
  });

  given('[case2] bulletins that are set', () => {
    const scene = useBeforeAll(async () => {
      const s = genScene();
      run({
        scene: s,
        args: [
          'set',
          '--slug',
          'dispatch-first',
          '--for',
          'role=director',
          '--author',
          'a fake director, on a fake order',
          '--say',
          '@stdin',
          '--expires-if',
          'the fake lesson-reminder work ships',
        ],
        stdin:
          'dispatch each lesson ask you see.\nuse auth as-human for now.\n',
      });
      run({
        scene: s,
        args: [
          'set',
          '--slug',
          'still-live-today',
          '--for',
          'role=director',
          '--author',
          'a fake author',
          '--say',
          'live through its last day.',
          '--expires-at',
          TODAY,
        ],
      });
      run({
        scene: s,
        args: [
          'set',
          '--slug',
          'long-gone',
          '--for',
          'role=director',
          '--author',
          'a fake author',
          '--say',
          'past its date.',
          '--expires-at',
          YESTERDAY,
        ],
      });
      run({
        scene: s,
        args: [
          'set',
          '--slug',
          'for-someone-else',
          '--for',
          'role=foreman',
          '--author',
          'a fake author',
          '--say',
          'a foreman notice.',
        ],
      });
      return s;
    });

    when('[t0] the file is read', () => {
      then('it has author, tag, expiry, and body as plaintext', () => {
        const text = readFileSync(
          join(scene.board, 'dispatch-first.md'),
          'utf8',
        );
        expect(text).toContain('slug: dispatch-first');
        expect(text).toContain('for: role=director');
        expect(text).toContain('author: a fake director, on a fake order');
        expect(text).toContain(`said-at: ${NOW}`);
        expect(text).toContain('expires-at: null');
        expect(text).toContain(
          'expires-if: the fake lesson-reminder work ships',
        );
        expect(text).toContain('dispatch each lesson ask you see.');
      });
    });

    when('[t1] get runs for the tag', () => {
      const result = useBeforeAll(async () =>
        run({ scene, args: ['get', '--for', 'role=director'] }),
      );
      then('it shows the active ones, and hides the expired one', () => {
        expect(result.stdout).toContain('dispatch-first');
        expect(result.stdout).toContain('still-live-today');
        expect(result.stdout).not.toContain('long-gone');
      });
      then('it hides a bulletin for another tag', () => {
        expect(result.stdout).not.toContain('for-someone-else');
      });
    });

    when('[t2] get runs with --include expired', () => {
      const result = useBeforeAll(async () =>
        run({
          scene,
          args: ['get', '--for', 'role=director', '--include', 'expired'],
        }),
      );
      then('it also shows the expired one, marked', () => {
        expect(result.stdout).toContain('long-gone ⌛ expired');
      });
    });

    when('[t3] get runs with no tag', () => {
      const result = useBeforeAll(async () => run({ scene, args: ['get'] }));
      then('it shows every active bulletin, of every tag', () => {
        expect(result.stdout).toContain('for-someone-else');
        expect(result.stdout).toContain('dispatch-first');
      });
    });

    when('[t4] the hook form runs for the tag', () => {
      const result = useBeforeAll(async () => run({ scene, args: HOOK }));
      then('it exits 0', () => {
        expect(result.exit).toEqual(0);
      });
      then('it prints the compact subscriber form', () => {
        expect(result.stdout).toContain('2 new');
        expect(asMasked(result.stdout)).toMatchSnapshot();
      });
    });

    when('[t5] the hook form runs with a bad arg', () => {
      const result = useBeforeAll(async () =>
        run({ scene, args: ['get', '--bogus', '--when', 'hook.onTalk'] }),
      );
      then('it still exits 0 (a hook that exits 2 blocks the turn)', () => {
        expect(result.exit).toEqual(0);
        expect(result.stderr).toContain('ConstraintError');
      });
    });

    when('[t6] the same slug is set again', () => {
      const result = useBeforeAll(async () =>
        run({
          scene,
          args: [
            'set',
            '--slug',
            'still-live-today',
            '--for',
            'role=director',
            '--author',
            'a fake author',
            '--say',
            'replaced text.',
          ],
        }),
      );
      then('it replaces the file, and says so', () => {
        expect(result.stdout).toContain('(replaced)');
        const text = readFileSync(
          join(scene.board, 'still-live-today.md'),
          'utf8',
        );
        expect(text).toContain('replaced text.');
        expect(text).not.toContain('live through its last day.');
      });
      then('the set output names the next prompt and the onTalk form', () => {
        expect(result.stdout).toContain('at its next prompt');
        expect(result.stdout).toContain('--when hook.onTalk');
      });
    });

    when('[t7] del runs, then runs again', () => {
      const results = useBeforeAll(async () => {
        const first = run({ scene, args: ['del', '--slug', 'dispatch-first'] });
        const gone = !existsSync(join(scene.board, 'dispatch-first.md'));
        const second = run({
          scene,
          args: ['del', '--slug', 'dispatch-first'],
        });
        return { first, gone, second };
      });
      then('it retires the bulletin', () => {
        expect(results.first.stdout).toContain('retired');
        expect(results.gone).toEqual(true);
      });
      then('a repeat is a no-op that exits 0', () => {
        expect(results.second.exit).toEqual(0);
        expect(results.second.stdout).toContain('naught to retire');
      });
    });
  });

  given('[case3] a set that omits a required field', () => {
    const scene = useBeforeAll(async () => genScene());

    when('[t0] --author is absent', () => {
      const result = useBeforeAll(async () =>
        run({
          scene,
          args: [
            'set',
            '--slug',
            'x',
            '--for',
            'role=director',
            '--say',
            'text',
          ],
        }),
      );
      then('it exits 2 and names the field', () => {
        expect(result.exit).toEqual(2);
        expect(result.stderr).toContain('ConstraintError');
        expect(result.stderr).toContain('--author is required');
      });
    });

    when('[t1] --expires-at is not a date', () => {
      const result = useBeforeAll(async () =>
        run({
          scene,
          args: [
            'set',
            '--slug',
            'x',
            '--for',
            'role=director',
            '--author',
            'a fake author',
            '--say',
            'text',
            '--expires-at',
            'next week',
          ],
        }),
      );
      then('it exits 2', () => {
        expect(result.exit).toEqual(2);
        expect(result.stderr).toContain('--expires-at');
      });
    });

    when('[t2] the body is empty', () => {
      const result = useBeforeAll(async () =>
        run({
          scene,
          args: [
            'set',
            '--slug',
            'x',
            '--for',
            'role=director',
            '--author',
            'a fake author',
            '--say',
            '@stdin',
          ],
          stdin: '  \n',
        }),
      );
      then('it exits 2', () => {
        expect(result.exit).toEqual(2);
        expect(result.stderr).toContain('body is empty');
      });
    });

    when('[t3] --for names a tag no seat subscribes to', () => {
      const result = useBeforeAll(async () =>
        run({
          scene,
          args: [
            'set',
            '--slug',
            'x',
            '--for',
            'director',
            '--author',
            'a fake author',
            '--say',
            'text',
          ],
        }),
      );
      then('it exits 2 and names the role=<slug> form', () => {
        expect(result.exit).toEqual(2);
        expect(result.stderr).toContain("--for 'director' reaches no seat");
        expect(result.stderr).toContain('--for role=director');
      });
    });

    when('[t4] --for has a character a tag may not', () => {
      const result = useBeforeAll(async () =>
        run({
          scene,
          args: [
            'set',
            '--slug',
            'x',
            '--for',
            'role=dir ector',
            '--author',
            'a fake author',
            '--say',
            'text',
          ],
        }),
      );
      then('it exits 2 and says so', () => {
        expect(result.exit).toEqual(2);
        expect(result.stderr).toContain('has a character a tag may not');
      });
    });
  });

  given('[case4] a set with --ttl', () => {
    const scene = useBeforeAll(async () => genScene());
    const setWithTtl = (ttl: string, slug: string) =>
      run({
        scene,
        args: [
          'set',
          '--slug',
          slug,
          '--for',
          'role=director',
          '--author',
          'a fake author',
          '--say',
          'lives for a while.',
          '--ttl',
          ttl,
        ],
      });

    when('[t0] --ttl 3h', () => {
      const result = useBeforeAll(async () => setWithTtl('3h', 'ttl-hours'));
      then('expires-at is now + 3 hours, as a UTC timestamp', () => {
        expect(result.exit).toEqual(0);
        expect(result.stdout).toContain(
          `expires-at: ${at({ minutes: 180 })} (now + 3h)`,
        );
        const text = readFileSync(join(scene.board, 'ttl-hours.md'), 'utf8');
        expect(text).toContain(`expires-at: ${at({ minutes: 180 })}`);
      });
    });

    when('[t1] --ttl in minutes and in days', () => {
      const results = useBeforeAll(async () => ({
        minutes: setWithTtl('90m', 'ttl-minutes'),
        days: setWithTtl('2d', 'ttl-days'),
      }));
      then('90m lands ninety minutes on', () => {
        expect(results.minutes.stdout).toContain(
          `expires-at: ${at({ minutes: 90 })}`,
        );
      });
      then('2d lands two days on', () => {
        expect(results.days.stdout).toContain(
          `expires-at: ${at({ minutes: 2 * 24 * 60 })}`,
        );
      });
    });

    when('[t2] --ttl is given with --expires-at', () => {
      const result = useBeforeAll(async () =>
        run({
          scene,
          args: [
            'set',
            '--slug',
            'both',
            '--for',
            'role=director',
            '--author',
            'a fake author',
            '--say',
            'text',
            '--ttl',
            '3h',
            '--expires-at',
            dayOf({ days: 1 }),
          ],
        }),
      );
      then('it exits 2 and names the conflict', () => {
        expect(result.exit).toEqual(2);
        expect(result.stderr).toContain('ConstraintError');
        expect(result.stderr).toContain('mutually exclusive');
      });
      then('it writes no file', () => {
        expect(existsSync(join(scene.board, 'both.md'))).toEqual(false);
      });
    });

    when('[t3] --ttl is malformed', () => {
      const results = useBeforeAll(async () => ({
        unit: setWithTtl('3x', 'bad-unit'),
        zero: setWithTtl('0h', 'bad-zero'),
        bare: setWithTtl('3', 'bad-bare'),
      }));
      then('each exits 2', () => {
        expect(results.unit.exit).toEqual(2);
        expect(results.zero.exit).toEqual(2);
        expect(results.bare.exit).toEqual(2);
        expect(results.unit.stderr).toContain('--ttl');
      });
    });

    when('[t4] the clock reaches the ttl', () => {
      const results = useBeforeAll(async () => ({
        before: run({
          scene,
          args: ['get', '--for', 'role=director'],
          now: atMs({ ms: BASE_MS + 180 * 60_000 - 1000 }),
        }),
        after: run({
          scene,
          args: ['get', '--for', 'role=director'],
          now: atMs({ ms: BASE_MS + 180 * 60_000 + 1000 }),
        }),
      }));
      then('the bulletin is live just before it', () => {
        expect(results.before.stdout).toContain('ttl-hours');
      });
      then('the bulletin is hidden just after it', () => {
        expect(results.after.stdout).not.toContain('ttl-hours');
      });
    });

    when('[t5] --ttl rides on get', () => {
      const result = useBeforeAll(async () =>
        run({ scene, args: ['get', '--for', 'role=director', '--ttl', '3h'] }),
      );
      then('it exits 2 (ttl applies to set only)', () => {
        expect(result.exit).toEqual(2);
        expect(result.stderr).toContain('--ttl applies to set only');
      });
    });
  });

  given('[case5] the hook form and its seen mark', () => {
    const scene = useBeforeAll(async () => {
      const s = genScene();
      const seed = (slug: string, tag: string, extra: string[] = []) =>
        run({
          scene: s,
          args: [
            'set',
            '--slug',
            slug,
            '--for',
            tag,
            '--author',
            'a fake author',
            '--say',
            `body of ${slug}.`,
            ...extra,
          ],
        });
      seed('alpha', 'role=director');
      seed('beta', 'role=director');
      seed('other', 'role=foreman');
      seed('old', 'role=director', ['--expires-at', YESTERDAY]);
      return s;
    });
    const markPath = (tag: string) =>
      join(scene.root, '.agent', '.bulletin', `seen.${tag}`);
    const post = (slug: string, now: string) =>
      run({
        scene,
        now,
        args: [
          'set',
          '--slug',
          slug,
          '--for',
          'role=director',
          '--author',
          'a fake author',
          '--say',
          `body of ${slug}.`,
        ],
      });

    when('[t0] a seat with no mark prompts', () => {
      const result = useBeforeAll(async () => run({ scene, args: HOOK }));
      then('it exits 0 and shows every active bulletin for its tag', () => {
        expect(result.exit).toEqual(0);
        expect(result.stdout).toContain('2 new');
        expect(result.stdout).toContain('alpha');
        expect(result.stdout).toContain('beta');
      });
      then('it hides the expired one and the other tag', () => {
        expect(result.stdout).not.toContain('old —');
        expect(result.stdout).not.toContain('other');
      });
      then('it records each as seen, keyed slug and said-at', () => {
        const mark = readFileSync(markPath('role=director'), 'utf8');
        expect(mark).toContain(`alpha|${NOW}`);
        expect(mark).toContain(`beta|${NOW}`);
      });
      then('it gitignores the mark dir', () => {
        const ignore = readFileSync(
          join(scene.root, '.agent', '.bulletin', '.gitignore'),
          'utf8',
        );
        expect(ignore.trim()).toEqual('*');
      });
    });

    when('[t1] the same seat prompts again', () => {
      const result = useBeforeAll(async () => run({ scene, args: HOOK }));
      then('it prints naught and exits 0', () => {
        expect(result.stdout).toEqual('');
        expect(result.exit).toEqual(0);
      });
    });

    when('[t2] a plain get runs', () => {
      const result = useBeforeAll(async () => {
        const before = readFileSync(markPath('role=director'), 'utf8');
        const got = run({ scene, args: ['get', '--for', 'role=director'] });
        const after = readFileSync(markPath('role=director'), 'utf8');
        return { got, before, after };
      });
      then('it still lists the seen bulletins (it ignores the mark)', () => {
        expect(result.got.stdout).toContain('alpha');
        expect(result.got.stdout).toContain('beta');
      });
      then('it leaves the mark as it was', () => {
        expect(result.after).toEqual(result.before);
      });
    });

    when('[t3] a new post shares a second with the seen ones', () => {
      useBeforeAll(async () => post('gamma', NOW));
      const result = useBeforeAll(async () => run({ scene, args: HOOK }));
      then(
        'it shows the new post only (keyed on slug, not said-at alone)',
        () => {
          expect(result.stdout).toContain('1 new');
          expect(result.stdout).toContain('gamma');
          expect(result.stdout).not.toContain('alpha');
        },
      );
    });

    when('[t4] alpha is reposted with a new said-at', () => {
      useBeforeAll(async () => post('alpha', at({ minutes: 5 })));
      const shown = useBeforeAll(async () =>
        run({ scene, args: HOOK, now: at({ minutes: 6 }) }),
      );
      const again = useBeforeAll(async () =>
        run({ scene, args: HOOK, now: at({ minutes: 7 }) }),
      );
      then('it shows alpha again, and only alpha', () => {
        expect(shown.stdout).toContain('1 new');
        expect(shown.stdout).toContain('alpha');
        expect(shown.stdout).not.toContain('beta');
        expect(shown.stdout).not.toContain('gamma');
      });
      then('the prompt after that prints naught', () => {
        expect(again.stdout).toEqual('');
        expect(again.exit).toEqual(0);
      });
    });

    when('[t5] a seat on another tag prompts', () => {
      const first = useBeforeAll(async () =>
        run({
          scene,
          args: ['get', '--for', 'role=foreman', '--when', 'hook.onTalk'],
        }),
      );
      const second = useBeforeAll(async () =>
        run({
          scene,
          args: ['get', '--for', 'role=foreman', '--when', 'hook.onTalk'],
        }),
      );
      then('it has its own mark: it sees its bulletin once', () => {
        expect(first.stdout).toContain('other');
        expect(second.stdout).toEqual('');
        expect(existsSync(markPath('role=foreman'))).toEqual(true);
      });
    });

    when('[t6] the bulletin dir is absent', () => {
      const fresh = useBeforeAll(async () => genScene());
      const result = useBeforeAll(async () =>
        run({ scene: fresh, args: HOOK }),
      );
      then('the hook prints naught, exits 0, and writes no mark', () => {
        expect(result.stdout).toEqual('');
        expect(result.exit).toEqual(0);
        expect(existsSync(join(fresh.root, '.agent'))).toEqual(false);
      });
    });

    when('[t7] the source alias hook.onStop is given', () => {
      const result = useBeforeAll(async () => {
        post('delta', at({ minutes: 10 }));
        return run({
          scene,
          args: ['get', '--for', 'role=director', '--when', 'hook.onStop'],
          now: at({ minutes: 11 }),
        });
      });
      then('it reads as the onTalk form: the new post, once', () => {
        expect(result.exit).toEqual(0);
        expect(result.stdout).toContain('1 new');
        expect(result.stdout).toContain('delta');
      });
    });
  });

  given('[case11] two clones of one tree, each with its serial', () => {
    const scene = useBeforeAll(async () => {
      const s = genScene();
      run({
        scene: s,
        args: [
          'set',
          '--slug',
          'swell-alert',
          '--for',
          '@all',
          '--author',
          'a fake author',
          '--say',
          'a big swell at the point; lessons move to the bay.',
        ],
      });
      return s;
    });
    const asSeat = (serial: string) =>
      run({ scene, args: HOOK, env: { RHACHET_CLONE_SERIAL: serial } });

    when('[t0] each clone prompts, then each prompts again', () => {
      const results = useBeforeAll(async () => ({
        mechanicFirst: asSeat('20fa7ac9'),
        foremanFirst: asSeat('4c1e8b27'),
        mechanicAgain: asSeat('20fa7ac9'),
        foremanAgain: asSeat('4c1e8b27'),
      }));
      then('each clone sees the post once', () => {
        expect(results.mechanicFirst.stdout).toContain('swell-alert');
        expect(results.foremanFirst.stdout).toContain('swell-alert');
        expect(results.mechanicAgain.stdout).toEqual('');
        expect(results.foremanAgain.stdout).toEqual('');
      });
      then('each mark is keyed by the clone serial', () => {
        const dir = join(scene.root, '.agent', '.bulletin');
        expect(existsSync(join(dir, 'seen.20fa7ac9'))).toEqual(true);
        expect(existsSync(join(dir, 'seen.4c1e8b27'))).toEqual(true);
        expect(existsSync(join(dir, 'seen.role=director'))).toEqual(false);
      });
      then(
        "the wake's moot check reads the very mark the skill wrote",
        async () => {
          // the skill (bash) writes the mark; the phone (ts) reads it. a drift of either path would
          // read '' forever, and every parked seat would be woken for a post it already saw
          const mark = await getOnePhoneWakeSeenMark({
            treeDir: scene.root,
            serial: '20fa7ac9',
          });
          expect(mark).toContain('swell-alert');

          // the key format is shared too: the moot check must match the key the skill wrote
          const post = readFileSync(
            join(scene.board, 'swell-alert.md'),
            'utf8',
          );
          const saidAt = /^said-at: (.+)$/m.exec(post)?.[1] ?? '';
          expect(saidAt).not.toEqual('');
          expect(
            isPhoneWakeMoot({
              seenMark: mark,
              post: { slug: 'swell-alert', saidAt },
            }),
          ).toEqual(true);
        },
      );
    });

    when('[t1] one clone reads it through a hook of another tag', () => {
      const result = useBeforeAll(async () =>
        run({
          scene,
          args: ['get', '--for', 'role=foreman', '--when', 'hook.onTalk'],
          env: { RHACHET_CLONE_SERIAL: '20fa7ac9' },
        }),
      );
      then(
        'the post is not shown twice: the mark is the clone, not the tag',
        () => {
          expect(result.stdout).toEqual('');
        },
      );
    });
  });

  given('[case12] a board with no $BULLETIN_DIR, in a git repo', () => {
    const scene = useBeforeAll(async () => {
      const s = genScene();
      spawnSync('git', ['init', '--quiet'], { cwd: s.root });
      const posted = run({
        scene: { root: s.root, board: null },
        args: [
          'set',
          '--slug',
          'board-home',
          '--for',
          '@all',
          '--author',
          'a fake author',
          '--say',
          'the board lives in the main checkout.',
        ],
      });
      const status = spawnSync('git', ['status', '--porcelain'], {
        cwd: s.root,
        encoding: 'utf8',
      });
      return { ...s, posted, status: status.stdout };
    });

    when('[t0] set runs', () => {
      then('the post lands under .agent/.bulletins of the checkout', () => {
        expect(scene.posted.exit).toEqual(0);
        expect(
          existsSync(join(scene.root, '.agent', '.bulletins', 'board-home.md')),
        ).toEqual(true);
      });
      then('the board dir ignores itself, so git sees no post', () => {
        const ignore = readFileSync(
          join(scene.root, '.agent', '.bulletins', '.gitignore'),
          'utf8',
        );
        expect(ignore.trim()).toEqual('*');
        expect(scene.status).not.toContain('board-home');
        expect(scene.status).not.toContain('.bulletins');
      });
    });
  });

  given('[case7] the verb arrives after the rhx prefix args', () => {
    // rhx calls the skill as `--skill bulletin --repo bhuild --role dispatcher <verb> ...`, so
    // the verb is never $1
    const PREFIX = [
      '--skill',
      'bulletin',
      '--repo',
      'bhuild',
      '--role',
      'dispatcher',
    ];
    const scene = useBeforeAll(async () => genScene());

    when('[t0] set runs with the prefix first', () => {
      const result = useBeforeAll(async () =>
        run({
          scene,
          args: [
            ...PREFIX,
            'set',
            '--slug',
            'via-rhx',
            '--for',
            'role=director',
            '--author',
            'a fake author',
            '--say',
            'posted through rhx.',
          ],
        }),
      );
      then('it posts, and exits 0', () => {
        expect(result.exit).toEqual(0);
        expect(result.stdout).toContain('bulletin set --slug via-rhx');
        expect(existsSync(join(scene.board, 'via-rhx.md'))).toEqual(true);
      });
    });

    when('[t1] the hook form runs with the prefix first', () => {
      const result = useBeforeAll(async () =>
        run({ scene, args: [...PREFIX, ...HOOK] }),
      );
      then('it shows the post once and exits 0', () => {
        expect(result.exit).toEqual(0);
        expect(result.stdout).toContain('via-rhx');
      });
    });

    when('[t2] two verbs are given', () => {
      const result = useBeforeAll(async () =>
        run({ scene, args: [...PREFIX, 'get', 'del', '--slug', 'via-rhx'] }),
      );
      then('it exits 2 and names both', () => {
        expect(result.exit).toEqual(2);
        expect(result.stderr).toContain("two verbs: 'get' and 'del'");
      });
    });
  });

  given('[case6] a plain get on a seat with no mark', () => {
    const scene = useBeforeAll(async () => {
      const s = genScene();
      mkdirSync(s.board, { recursive: true });
      run({
        scene: s,
        args: [
          'set',
          '--slug',
          'alpha',
          '--for',
          'role=director',
          '--author',
          'a fake author',
          '--say',
          'body.',
        ],
      });
      return s;
    });

    when('[t0] get runs', () => {
      const result = useBeforeAll(async () =>
        run({ scene, args: ['get', '--for', 'role=director'] }),
      );
      then('it neither reads nor writes a mark', () => {
        expect(result.stdout).toContain('alpha');
        expect(existsSync(join(scene.root, '.agent'))).toEqual(false);
      });
    });
  });

  given('[case13] a --brief a live seat must re-read in full', () => {
    const BRIEF = 'briefs/rule.forbid.fixture-reload.md';
    const scene = useBeforeAll(async () => {
      const s = genScene();
      mkdirSync(s.board, { recursive: true });
      mkdirSync(join(s.root, 'briefs'), { recursive: true });
      writeFileSync(
        join(s.root, BRIEF),
        '# rule.forbid.fixture-reload\n\nthe full fixture rule body.\n',
      );
      return s;
    });

    when('[t0] a bulletin names an absent --brief', () => {
      const result = useBeforeAll(async () =>
        run({
          scene,
          args: [
            'set',
            '--slug',
            'gone',
            '--for',
            'role=director',
            '--author',
            'a fake author',
            '--say',
            'new brief unlocked.',
            '--brief',
            'briefs/absent.md',
          ],
        }),
      );
      then('it is refused, exit 2', () => {
        expect(result.exit).toEqual(2);
        expect(result.stderr).toContain('is not a file in this tree');
      });
    });

    when('[t1] a bulletin names a real --brief, and the hook form runs', () => {
      const result = useBeforeAll(async () => {
        run({
          scene,
          args: [
            'set',
            '--slug',
            'reload',
            '--for',
            'role=director',
            '--author',
            'a fake author',
            '--ttl',
            '3h',
            '--say',
            `new brief unlocked: ${BRIEF}`,
            '--brief',
            BRIEF,
          ],
        });
        return run({ scene, args: HOOK });
      });
      then('the hook inlines the brief body in full', () => {
        expect(result.exit).toEqual(0);
        expect(result.stdout).toContain(
          `re-read in full — your session may predate it: ${BRIEF}`,
        );
        expect(result.stdout).toContain('the full fixture rule body.');
      });
      then('the hook form with its inlined brief matches its snapshot', () => {
        expect(asMasked(result.stdout)).toMatchSnapshot();
      });
      then('the stored bulletin records the brief path', () => {
        const stored = readFileSync(join(scene.board, 'reload.md'), 'utf8');
        expect(stored).toContain(`brief: ${BRIEF}`);
      });
    });

    when(
      '[t2] the brief is absent from the worktree that reads the post',
      () => {
        const result = useBeforeAll(async () => {
          const other = genScene();
          return run({
            scene: { root: other.root, board: scene.board },
            args: HOOK,
          });
        });
        then('the hook names where to read it, and exits 0', () => {
          expect(result.exit).toEqual(0);
          expect(result.stdout).toContain(
            'absent from this worktree: the post came from a branch that adds it; read it there',
          );
        });
      },
    );

    when(
      '[t3] the pointer is read just before, then just after, its ttl',
      () => {
        const result = useBeforeAll(async () => {
          const GET = ['get', '--for', 'role=director'];
          return {
            before: run({
              scene,
              args: GET,
              now: atMs({ ms: BASE_MS + 180 * 60_000 - 1000 }),
            }),
            after: run({
              scene,
              args: GET,
              now: atMs({ ms: BASE_MS + 180 * 60_000 + 1000 }),
            }),
          };
        });
        then('it shows before its ttl', () => {
          expect(result.before.exit).toEqual(0);
          expect(result.before.stdout).toContain('reload');
        });
        then('it retires after its ttl', () => {
          expect(result.after.exit).toEqual(0);
          expect(result.after.stdout).not.toContain('reload');
        });
      },
    );
  });

  given(
    '[case8] a post with no expiry, already shown at a prompt, then a session restart',
    () => {
      const BOOT = ['get', '--for', 'role=director', '--when', 'hook.onBoot'];
      const scene = useBeforeAll(async () => {
        const s = genScene();
        mkdirSync(s.board, { recursive: true });
        run({
          scene: s,
          args: [
            'set',
            '--slug',
            'open-hours',
            '--for',
            '@all',
            '--author',
            'a fake author',
            '--say',
            'the board shop is shut until the late shift.',
          ],
        });
        run({
          scene: s,
          args: [
            'set',
            '--slug',
            'old-notice',
            '--for',
            'role=director',
            '--author',
            'a fake author',
            '--say',
            'an expired notice.',
            '--expires-at',
            YESTERDAY,
          ],
        });
        // the seat saw it once, at a prompt, before its context was compacted away
        run({ scene: s, args: HOOK });
        return s;
      });

      when('[t0] the prompt form runs again', () => {
        const result = useBeforeAll(async () => run({ scene, args: HOOK }));
        then('it prints naught: the seen mark is kept', () => {
          expect(result.exit).toEqual(0);
          expect(result.stdout).toEqual('');
        });
      });

      when('[t1] the session-start form runs', () => {
        const result = useBeforeAll(async () => run({ scene, args: BOOT }));
        then('it shows the active post again, seen or not', () => {
          expect(result.exit).toEqual(0);
          expect(result.stdout).toContain('1 active');
          expect(result.stdout).toContain('open-hours');
          expect(result.stdout).toContain(
            'the board shop is shut until the late shift.',
          );
        });
        then('it omits the expired one', () => {
          expect(result.stdout).not.toContain('old-notice');
        });
        then('it does not grow the seen mark with a duplicate', () => {
          const mark = readFileSync(
            join(scene.root, '.agent', '.bulletin', 'seen.role=director'),
            'utf8',
          );
          expect(
            mark.split('\n').filter((l) => l.startsWith('open-hours|')).length,
          ).toEqual(1);
        });
      });

      when('[t2] a bad --when value is given', () => {
        const result = useBeforeAll(async () =>
          run({
            scene,
            args: ['get', '--for', 'role=director', '--when', 'hook.onNever'],
          }),
        );
        then('it is refused, exit 2', () => {
          expect(result.exit).toEqual(2);
          expect(result.stderr).toContain(
            '--when takes hook.onTalk or hook.onBoot',
          );
        });
      });
    },
  );

  given('[case10] a law posted as a bulletin', () => {
    const scene = useBeforeAll(async () => {
      const s = genScene();
      mkdirSync(s.board, { recursive: true });
      return s;
    });
    const base = ['set', '--for', 'role=director', '--author', 'a fake author'];

    when('[t0] the expires-if names a rule change', () => {
      const result = useBeforeAll(async () =>
        run({
          scene,
          args: [
            ...base,
            '--slug',
            'law-a',
            '--say',
            'grant quota at hire.',
            '--expires-if',
            'the human changes this rule',
          ],
        }),
      );
      then('it is refused, exit 2, and names a world event as the cure', () => {
        expect(result.exit).toEqual(2);
        expect(result.stderr).toContain('✋ ConstraintError:');
        expect(result.stderr).toContain(
          "--expires-if names an order or rule change ('the human changes this rule'), not a world event",
        );
        expect(result.stderr).toContain(
          "an expiry must name a world event the condition ends on (e.g. 'the forecast api is back up')",
        );
      });
      then('it writes no file', () => {
        expect(existsSync(join(scene.board, 'law-a.md'))).toEqual(false);
      });
    });

    when('[t1] the body declares a law', () => {
      const result = useBeforeAll(async () =>
        run({
          scene,
          args: [
            ...base,
            '--slug',
            'law-b',
            '--say',
            'a director must never run a commit.',
          ],
        }),
      );
      then(
        'it is refused, exit 2, and names the rule and the paved form',
        () => {
          expect(result.exit).toEqual(2);
          expect(result.stderr).toContain('the body declares a law');
          expect(result.stderr).toContain(
            'rule.forbid.broadcast-what-a-brief-owns',
          );
          expect(result.stderr).toContain(
            "--ttl 3h --say 'new brief unlocked: <path>'",
          );
          expect(existsSync(join(scene.board, 'law-b.md'))).toEqual(false);
        },
      );
    });

    when('[t2] a pointer to an enrolled brief, with a ttl', () => {
      const result = useBeforeAll(async () =>
        run({
          scene,
          args: [
            ...base,
            '--slug',
            'ptr',
            '--ttl',
            '3h',
            '--say',
            'new brief unlocked: briefs/rule.forbid.x.md — directors never run a commit',
          ],
        }),
      );
      then('it is posted', () => {
        expect(result.exit).toEqual(0);
        expect(existsSync(join(scene.board, 'ptr.md'))).toEqual(true);
      });
    });

    when('[t2.1] a pointer to an enrolled brief, with no ttl', () => {
      const result = useBeforeAll(async () =>
        run({
          scene,
          args: [
            ...base,
            '--slug',
            'ptr-forever',
            '--say',
            'new brief unlocked: briefs/rule.forbid.x.md',
          ],
        }),
      );
      then('it is refused, exit 2, and the cure names --ttl', () => {
        expect(result.exit).toEqual(2);
        expect(result.stderr).toContain('a pointer with no ttl');
        expect(result.stderr).toContain('--ttl 3h');
        expect(existsSync(join(scene.board, 'ptr-forever.md'))).toEqual(false);
      });
    });

    when('[t3] a temporary fact that ends on a world event', () => {
      const result = useBeforeAll(async () =>
        run({
          scene,
          args: [
            ...base,
            '--slug',
            'stopgap',
            '--say',
            'push as human until the bot token lands.',
            '--expires-if',
            'the bot token release lands',
          ],
        }),
      );
      then('it is posted', () => {
        expect(result.exit).toEqual(0);
      });
    });
  });

  given(
    '[case9] a full board, read by the prompt hook under a hook timeout',
    () => {
      // a shim dir counts each awk and date fork, so the bound is deterministic under any load
      const scene = useBeforeAll(async () => {
        const s = genScene();
        const shims = join(s.root, 'shims');
        mkdirSync(shims, { recursive: true });
        for (const bin of ['awk', 'date']) {
          writeFileSync(
            join(shims, bin),
            `#!/usr/bin/env bash\necho ${bin} >>"${join(s.root, 'forks.log')}"\nexec /usr/bin/${bin} "$@"\n`,
            { mode: 0o755 },
          );
        }
        for (let i = 0; i < 40; i++)
          run({
            scene: s,
            args: [
              'set',
              '--slug',
              `post-${i}`,
              '--for',
              i % 2 === 0 ? 'role=director' : '@all',
              '--author',
              'a fake author',
              '--say',
              `post number ${i}.`,
              '--expires-at',
              NEXT_MONTH,
            ],
          });
        return { ...s, shims };
      });

      when('[t0] the prompt hook runs over 40 posts', () => {
        const result = useBeforeAll(async () =>
          run({
            scene,
            args: HOOK,
            env: { PATH: `${scene.shims}:${process.env.PATH ?? ''}` },
          }),
        );
        then('it shows every post', () => {
          expect(result.exit).toEqual(0);
          expect(result.stdout).toContain('post-0');
          expect(result.stdout).toContain('post-39');
        });
        then(
          'it forks awk and date a bounded number of times, never once per post',
          () => {
            const forks = readFileSync(join(scene.root, 'forks.log'), 'utf8')
              .split('\n')
              .filter(Boolean);
            expect(forks.length).toBeLessThan(10);
          },
        );
      });

      when('[t1] the dispatcher role declares the bulletin hooks', () => {
        const onBrain = ROLE_DISPATCHER.hooks?.onBrain;
        const bulletinHooks = [
          ...(onBrain?.onTalk ?? []),
          ...(onBrain?.onBoot ?? []),
        ].filter((hook) => hook.command.includes('bulletin.sh get'));
        then('onTalk and onBoot each read @all, at a 180s timeout', () => {
          expect(bulletinHooks.length).toEqual(2);
          expect(
            (onBrain?.onTalk ?? []).some((h) =>
              h.command.includes('--for @all --when hook.onTalk'),
            ),
          ).toEqual(true);
          expect(
            (onBrain?.onBoot ?? []).some((h) =>
              h.command.includes('--for @all --when hook.onBoot'),
            ),
          ).toEqual(true);
          for (const hook of bulletinHooks)
            expect(hook.timeout).toEqual('PT180S');
        });
      });
    },
  );

  given('[case14] a set whose wake cannot run', () => {
    // the temp dir has no node_modules, so the wake's import fails: the post must still land
    const scene = useBeforeAll(async () => genScene());

    when('[t0] set runs with the wake on', () => {
      const result = useBeforeAll(async () =>
        run({
          scene,
          args: [
            'set',
            '--slug',
            'wake-fault',
            '--for',
            '@all',
            '--author',
            'a fake author',
            '--say',
            'the wax shipment is late.',
          ],
          env: { BULLETIN_WAKE: 'on' },
        }),
      );
      then('the post lands, and set exits 0', () => {
        expect(result.exit).toEqual(0);
        expect(existsSync(join(scene.board, 'wake-fault.md'))).toEqual(true);
      });
      then('the fault is one stderr line that names the fallback', () => {
        expect(result.stderr).toContain(
          '💥 MalfunctionError: posted, but the wake did not run. each seat sees the post at its next prompt',
        );
      });
      then('the post and its fault line match their snapshot', () => {
        // the node error behind the line names host paths, so only the fault line itself is snapped
        const faultLine = result.stderr
          .split('\n')
          .filter((line) => line.startsWith('💥 MalfunctionError:'))
          .join('\n');
        expect(
          `${asMasked(result.stdout).split(scene.root).join('<root>')}\n---\n${faultLine}`,
        ).toMatchSnapshot();
      });
    });
  });

  given('[case14c] a clone that posts', () => {
    const scene = useBeforeAll(async () => genScene());

    when('[t0] the clone sets a post, then prompts', () => {
      const results = useBeforeAll(async () => {
        const posted = run({
          scene,
          args: [
            'set',
            '--slug',
            'own-post',
            '--for',
            '@all',
            '--author',
            'a fake author',
            '--say',
            'the wax shipment is late.',
          ],
          env: { RHACHET_CLONE_SERIAL: '0d1e2c3f' },
        });
        const prompted = run({
          scene,
          args: ['get', '--for', '@all', '--when', 'hook.onTalk'],
          env: { RHACHET_CLONE_SERIAL: '0d1e2c3f' },
        });
        const peer = run({
          scene,
          args: ['get', '--for', '@all', '--when', 'hook.onTalk'],
          env: { RHACHET_CLONE_SERIAL: '20fa7ac9' },
        });
        return { posted, prompted, peer };
      });
      then('the poster is not shown its own post', () => {
        expect(results.posted.exit).toEqual(0);
        expect(results.prompted.stdout).toEqual('');
      });
      then("the poster's wake is moot: its mark has the post", async () => {
        const mark = await getOnePhoneWakeSeenMark({
          treeDir: scene.root,
          serial: '0d1e2c3f',
        });
        expect(mark).toContain('own-post|');
      });
      then('a peer clone is still shown it', () => {
        expect(results.peer.stdout).toContain('own-post');
      });
    });
  });

  given('[case14a] a set with the wake off', () => {
    const scene = useBeforeAll(async () => genScene());

    when('[t0] set runs with $BULLETIN_WAKE=off', () => {
      const result = useBeforeAll(async () =>
        run({
          scene,
          args: [
            'set',
            '--slug',
            'wake-off',
            '--for',
            '@all',
            '--author',
            'a fake author',
            '--say',
            'the wax shipment is late.',
          ],
        }),
      );
      then('the off wake is one stdout line, never silent', () => {
        expect(result.exit).toEqual(0);
        expect(result.stdout).toContain(
          'woke: off ($BULLETIN_WAKE=off; each seat sees the post at its next prompt)',
        );
      });
    });
  });

  given('[case14b] a set whose wake runs, in a repo with no seat', () => {
    // the scene is a git repo whose node_modules resolves this package, so the skill's real call
    // into cli.bulletinWake runs, flags and all; no seat is reached, so no daemon is spawned
    const scene = useBeforeAll(async () => {
      const sceneBase = genScene();
      spawnSync('git', ['init', '--quiet', sceneBase.root]);
      symlinkSync(
        join(__dirname, '..', '..', '..', '..', 'node_modules'),
        join(sceneBase.root, 'node_modules'),
      );
      return sceneBase;
    });

    when('[t0] set runs with the wake on', () => {
      const result = useBeforeAll(async () =>
        run({
          scene,
          args: [
            'set',
            '--slug',
            'wake-seam',
            '--for',
            'role=director',
            '--author',
            'a fake author',
            '--say',
            'the wax shipment is late.',
          ],
          env: { BULLETIN_WAKE: 'on' },
        }),
      );
      then('the post lands, and set exits 0 with no fault', () => {
        expect(result.exit).toEqual(0);
        expect(existsSync(join(scene.board, 'wake-seam.md'))).toEqual(true);
        expect(result.stderr).not.toContain('MalfunctionError');
      });
      then('the wake ran and names the zero seats it queued', () => {
        expect(result.stdout).toContain(
          'woke: 0 seats queued (no live seat is reached; each reads the post at its next start)',
        );
      });
      then('the set output matches its snapshot', () => {
        expect(
          asMasked(result.stdout).split(scene.root).join('<root>'),
        ).toMatchSnapshot();
      });
    });
  });

  given(
    '[case14d] a set whose wake runs, on a roster that cannot be read',
    () => {
      // the real cli.bulletinWake runs; the rhachet it reads the roster through fails, which is a
      // known fault: one stderr line from the wake cli, and the set still exits 0
      const scene = useBeforeAll(async () => {
        const sceneBase = genScene();
        spawnSync('git', ['init', '--quiet', sceneBase.root]);
        symlinkSync(
          join(__dirname, '..', '..', '..', '..', 'node_modules'),
          join(sceneBase.root, 'node_modules'),
        );
        const binBroken = join(sceneBase.root, 'rhachet-broken');
        writeFileSync(
          binBroken,
          '#!/usr/bin/env bash\necho "the roster is out to sea" >&2\nexit 1\n',
          { mode: 0o755 },
        );
        return { ...sceneBase, binBroken };
      });

      when('[t0] set runs with the wake on', () => {
        const result = useBeforeAll(async () =>
          run({
            scene,
            args: [
              'set',
              '--slug',
              'wake-roster-fault',
              '--for',
              'role=director',
              '--author',
              'a fake author',
              '--say',
              'the wax shipment is late.',
            ],
            env: { BULLETIN_WAKE: 'on', PHONE_RHACHET_BIN: scene.binBroken },
          }),
        );
        then('the post lands, and set exits 0', () => {
          expect(result.exit).toEqual(0);
          expect(existsSync(join(scene.board, 'wake-roster-fault.md'))).toEqual(
            true,
          );
        });
        then(
          'the wake cli ran: it is a known fault, never the defect line',
          () => {
            expect(result.stdout).toContain('woke: ');
            expect(result.stderr).not.toContain(
              'posted, but the wake did not run',
            );
          },
        );
        then('the set output and the fault stderr match their snapshot', () => {
          // the fault names the tree by its temp dir name, so that name is masked too
          const treeName = scene.root.split('/').pop() ?? scene.root;
          const masked = (text: string) =>
            asMasked(text)
              .split(scene.root)
              .join('<root>')
              .split(treeName)
              .join('<tree>');
          expect(
            `${masked(result.stdout)}\n---\n${masked(result.stderr)}`,
          ).toMatchSnapshot();
        });
      });
    },
  );

  given('[case15] a set whose words read like a hook form', () => {
    const scene = useBeforeAll(async () => genScene());

    when('[t0] the slug is valid but the body names hook.onTalk', () => {
      const result = useBeforeAll(async () =>
        run({
          scene,
          args: [
            'set',
            '--slug',
            'hook-note',
            '--for',
            '@all',
            '--author',
            'a fake author',
            '--say',
            'hook.onTalk',
          ],
        }),
      );
      then('it is a plain set: it posts and prints its tree', () => {
        expect(result.exit).toEqual(0);
        expect(result.stdout).toContain('🦫 posted');
        expect(existsSync(join(scene.board, 'hook-note.md'))).toEqual(true);
      });
    });

    when('[t1] a bad set names hook.onBoot as its author', () => {
      const result = useBeforeAll(async () =>
        run({
          scene,
          args: [
            'set',
            '--slug',
            'Bad Slug',
            '--for',
            '@all',
            '--author',
            'hook.onBoot',
            '--say',
            'x',
          ],
        }),
      );
      then('the refusal still exits 2, never the silent hook exit 0', () => {
        expect(result.exit).toEqual(2);
        expect(result.stderr).toContain('--slug');
      });
    });
  });

  given('[case16] a flag with no value at the end of the args', () => {
    const scene = useBeforeAll(async () => genScene());

    when('[t0] get ends with a bare --for', () => {
      const result = useBeforeAll(async () =>
        run({ scene, args: ['get', '--for'] }),
      );
      then('it exits 2 and names the flag, never loops', () => {
        expect(result.exit).toEqual(2);
        expect(result.stderr).toContain(
          '✋ ConstraintError: --for needs a value',
        );
      });
    });

    when('[t1] set ends with a bare --say', () => {
      const result = useBeforeAll(async () =>
        run({
          scene,
          args: [
            'set',
            '--slug',
            'x',
            '--for',
            '@all',
            '--author',
            'a',
            '--say',
          ],
        }),
      );
      then('it exits 2 and names the flag', () => {
        expect(result.exit).toEqual(2);
        expect(result.stderr).toContain('--say needs a value');
      });
    });

    when('[t2] the hook form ends with a bare --for', () => {
      const result = useBeforeAll(async () =>
        run({ scene, args: ['get', '--when', 'hook.onTalk', '--for'] }),
      );
      then('the hook form still never exits 2', () => {
        expect(result.exit).toEqual(0);
        expect(result.stderr).toContain('--for needs a value');
      });
    });

    when(
      '[t3] the args arrive behind the `--` that `rhachet run` passes through',
      () => {
        const result = useBeforeAll(async () => {
          const behind = run({
            scene,
            args: ['--skill', 'bulletin', '--', 'get', '--for', '@all'],
          });
          const ahead = run({ scene, args: ['--', 'get', '--for', '@all'] });
          return { behind, ahead };
        });
        then('the separator carries no arg, so each call reads', () => {
          expect(result.behind.exit).toEqual(0);
          expect(result.behind.stderr).not.toContain('unknown');
          expect(result.ahead.exit).toEqual(0);
          expect(result.ahead.stderr).not.toContain('unknown');
        });
      },
    );

    when(
      '[t4] a mistyped verb arrives behind the --skill that rhx passes',
      () => {
        const result = useBeforeAll(async () =>
          run({
            scene,
            args: ['--skill', 'bulletin', 'sned', '--for', '@all'],
          }),
        );
        then('it exits 2 and names the four verbs, not the flags', () => {
          expect(result.exit).toEqual(2);
          expect(result.stderr).toContain(
            "✋ ConstraintError: unknown verb 'sned' — this skill takes set, get, del, or check.",
          );
        });
      },
    );

    when('[t5] a refused set names --when hook.onTalk', () => {
      const result = useBeforeAll(async () =>
        run({
          scene,
          args: [
            'set',
            '--slug',
            'Bad Slug',
            '--for',
            '@all',
            '--author',
            'a',
            '--ttl',
            '3h',
            '--say',
            'surf is up',
            '--when',
            'hook.onTalk',
          ],
        }),
      );
      then('it still exits 2: only a read rides the hook form soft', () => {
        expect(result.exit).toEqual(2);
        expect(result.stderr).toContain('✋ ConstraintError:');
      });
    });
  });

  given('[case17] a role subscriber and an @all post', () => {
    const scene = useBeforeAll(async () => {
      const s = genScene();
      run({
        scene: s,
        args: [
          'set',
          '--slug',
          'swell-alert',
          '--for',
          '@all',
          '--author',
          'a fake author',
          '--say',
          'big swell at dawn.',
        ],
      });
      return s;
    });

    when('[t0] the director hook form runs', () => {
      const result = useBeforeAll(async () => run({ scene, args: HOOK }));
      then('the header names both tags the seat reads', () => {
        expect(result.stdout).toContain(
          '📢 bulletins for role=director + @all — 1 new',
        );
      });
    });

    when('[t1] the @all hook form runs', () => {
      const result = useBeforeAll(async () =>
        run({ scene, args: ['get', '--for', '@all', '--when', 'hook.onBoot'] }),
      );
      then('the header names @all once', () => {
        expect(result.stdout).toContain('📢 bulletins for @all — 1 active');
      });
    });
  });

  given('[case18] a set caught mid-write by a read (c2)', () => {
    // a set writes a dot-named temp file in the board dir, then renames it into place; a read
    // that lands between the two must see the prior whole post, never the half-written one
    const scene = useBeforeAll(async () => {
      const s = genScene();
      run({
        scene: s,
        args: [
          'set',
          '--slug',
          'swell-alert',
          '--for',
          '@all',
          '--author',
          'bert',
          '--say',
          'big swell at dawn.',
        ],
      });
      writeFileSync(
        join(s.board, '.swell-alert.Ab12Cd'),
        'slug: swell-alert\nfor: @all\nauthor: bert\nsaid-at: ',
      );
      return s;
    });

    when('[t0] get and the hook form run', () => {
      const results = useBeforeAll(async () => ({
        get: run({ scene, args: ['get', '--output', 'json'] }),
        hook: run({ scene, args: HOOK }),
      }));
      then('each reads one whole post, never the half-written file', () => {
        const posts = JSON.parse(results.get.stdout);
        expect(posts.length).toEqual(1);
        expect(posts[0].body).toEqual('big swell at dawn.');
        expect(results.hook.stdout).toContain('1 new');
        expect(results.hook.stdout).toContain('big swell at dawn.');
      });
    });
  });

  given('[case19] a board cut over from the source dir by a copy', () => {
    // the cutover is a copy of each post file into the new board: the format is the same, so each
    // post reads as before, and each seat is shown each post once more under its new mark
    const scene = useBeforeAll(async () => {
      const source = genScene();
      run({
        scene: source,
        args: [
          'set',
          '--slug',
          'swell-alert',
          '--for',
          'role=director',
          '--author',
          'bert',
          '--say',
          'big swell at dawn.',
        ],
      });
      run({
        scene: source,
        args: [
          'set',
          '--slug',
          'wax-late',
          '--for',
          '@all',
          '--author',
          'bert',
          '--say',
          'the wax shipment is late.',
        ],
      });
      const target = genScene();
      mkdirSync(target.board, { recursive: true });
      for (const slug of ['swell-alert', 'wax-late'])
        writeFileSync(
          join(target.board, `${slug}.md`),
          readFileSync(join(source.board, `${slug}.md`), 'utf8'),
        );
      return { source, target };
    });

    when('[t0] the seat reads the new board', () => {
      const results = useBeforeAll(async () => ({
        get: run({ scene: scene.target, args: ['get', '--output', 'json'] }),
        first: run({ scene: scene.target, args: HOOK }),
        second: run({ scene: scene.target, args: HOOK }),
      }));
      then('no post is lost in the copy', () => {
        const posts = JSON.parse(results.get.stdout);
        expect(asSlugs(posts).sort()).toEqual(['swell-alert', 'wax-late']);
      });
      then('the seat is shown each post once, then naught', () => {
        expect(results.first.stdout).toContain('2 new');
        expect(results.second.stdout).toEqual('');
      });
    });

    when('[t1] the copy has not run: posts sit only in the source dir', () => {
      // m0: the port reads .agent/.bulletins, so a board left in the source dir is unseen until
      // the copy; the hook must stay quiet and exit 0, never block the turn
      const results = useBeforeAll(async () => {
        const repo = genScene();
        spawnSync('git', ['init', '--quiet'], { cwd: repo.root });
        const dirSource = join(repo.root, '.agent', 'bulletins');
        mkdirSync(dirSource, { recursive: true });
        writeFileSync(
          join(dirSource, 'swell-alert.md'),
          readFileSync(join(scene.source.board, 'swell-alert.md'), 'utf8'),
        );
        const scenePort = { root: repo.root, board: null };
        return {
          hook: run({ scene: scenePort, args: HOOK }),
          get: run({ scene: scenePort, args: ['get', '--output', 'json'] }),
        };
      });
      then('the hook prints naught and exits 0, with no error', () => {
        expect(results.hook).toMatchObject({ exit: 0, stdout: '', stderr: '' });
      });
      then('get shows the new board empty, so the copy is the one cure', () => {
        expect(results.get.exit).toEqual(0);
        expect(JSON.parse(results.get.stdout)).toEqual([]);
      });
    });
  });
});

// .why = the contract a seat and a human read is the stdout; one snapshot per variant lets a
//        reviewer see each shape whole, and catches drift in any of them
describe('bulletin — contract snapshots', () => {
  afterAll(() => {
    for (const dir of dirsTemp) rmSync(dir, { recursive: true, force: true });
  });

  // a snapshot must read the same on any run: mask the clocks and the temp root
  const asSnap = (input: {
    scene: { root: string };
    result: { stdout: string; stderr: string; exit: number };
  }) => ({
    exit: input.result.exit,
    stdout: asMasked(
      input.result.stdout.split(input.scene.root).join('<root>'),
    ),
    stderr: asMasked(
      input.result.stderr.split(input.scene.root).join('<root>'),
    ),
  });

  const SET_SWELL = [
    'set',
    '--slug',
    'swell-alert',
    '--for',
    'role=director',
    '--author',
    'bert',
    '--ttl',
    '3h',
    '--expires-if',
    'the swell drops under two meters',
    '--say',
    '@stdin',
  ];

  given('[case1] one board, walked through every verb', () => {
    const scene = useBeforeAll(async () => genScene());
    const results = useBeforeAll(async () => {
      const step = (args: string[], stdin?: string) =>
        asSnap({ scene, result: run({ scene, args, stdin }) });
      return {
        getEmpty: step(['get', '--for', 'role=director']),
        jsonEmpty: step(['get', '--output', 'json']),
        setNew: step(
          SET_SWELL,
          'big swell at dawn; lessons move to the bay.\n',
        ),
        setReplaced: step(
          SET_SWELL,
          'big swell at dawn; lessons move to the cove.\n',
        ),
        setOld: step([
          'set',
          '--slug',
          'old-wax',
          '--for',
          '@all',
          '--author',
          'bert',
          '--expires-at',
          YESTERDAY,
          '--say',
          'the wax shipment is late.',
        ]),
        getPopulated: step(['get', '--for', 'role=director']),
        getExpired: step(['get', '--include', 'expired']),
        jsonPopulated: step(['get', '--output', 'json']),
        onTalk: step(HOOK),
        onTalkAgain: step(HOOK),
        onBoot: step([
          'get',
          '--for',
          'role=director',
          '--when',
          'hook.onBoot',
        ]),
        check: step(['check']),
        checkFor: step(['check', '--for', 'role=director']),
        delRetired: step(['del', '--slug', 'swell-alert']),
        delAbsent: step(['del', '--slug', 'swell-alert']),
        help: step(['--help']),
      };
    });

    when('[t0] each verb ran in turn', () => {
      then('get on an empty board', () => {
        expect(results.getEmpty.exit).toEqual(0);
        expect(results.getEmpty).toMatchSnapshot();
      });
      then('get --output json on an empty board', () => {
        expect(results.jsonEmpty.stdout.trim()).toEqual('[]');
        expect(results.jsonEmpty).toMatchSnapshot();
      });
      then('set of a new post', () => {
        expect(results.setNew.stdout).toContain('(new)');
        expect(results.setNew).toMatchSnapshot();
      });
      then('set that replaces a post', () => {
        expect(results.setReplaced.stdout).toContain('(replaced)');
        expect(results.setReplaced).toMatchSnapshot();
      });
      then('get on a board with posts', () => {
        expect(results.getPopulated.stdout).toContain('swell-alert');
        expect(results.getPopulated.stdout).not.toContain('old-wax');
        expect(results.getPopulated).toMatchSnapshot();
      });
      then('get --include expired', () => {
        expect(results.getExpired.stdout).toContain('old-wax ⌛ expired');
        expect(results.getExpired).toMatchSnapshot();
      });
      then('get --output json on a board with posts', () => {
        expect(JSON.parse(results.jsonPopulated.stdout).length).toEqual(1);
        expect(results.jsonPopulated).toMatchSnapshot();
      });
      then('the onTalk form, first and second prompt', () => {
        expect(results.onTalk.stdout).toContain('1 new');
        expect(results.onTalkAgain.stdout).toEqual('');
        expect(results.onTalk).toMatchSnapshot();
      });
      then('the onBoot form', () => {
        expect(results.onBoot.stdout).toContain('1 active');
        expect(results.onBoot).toMatchSnapshot();
      });
      then('check', () => {
        expect(results.check.exit).toEqual(0);
        expect(results.check).toMatchSnapshot();
      });
      then('check --for a tag names the tag it audits', () => {
        expect(results.checkFor.exit).toEqual(0);
        expect(results.checkFor.stdout).toContain(
          '📢 bulletin check --for role=director',
        );
        expect(results.checkFor).toMatchSnapshot();
      });
      then('del that retires a post, then del of an absent one', () => {
        expect(results.delRetired.stdout).toContain('retired');
        expect(results.delAbsent.stdout).toContain('naught to retire');
        expect(results.delRetired).toMatchSnapshot();
        expect(results.delAbsent).toMatchSnapshot();
      });
      then('--help', () => {
        expect(results.help.exit).toEqual(0);
        expect(results.help).toMatchSnapshot();
      });
    });
  });

  given('[case3] one board, walked through the flags each trigger owes', () => {
    const BRIEF = 'briefs/rule.forbid.fixture.md';
    const scene = useBeforeAll(async () => {
      const s = genScene();
      mkdirSync(join(s.root, 'briefs'), { recursive: true });
      writeFileSync(
        join(s.root, BRIEF),
        '# rule.forbid.fixture\n\nthe rule.\n',
      );
      mkdirSync(join(s.root, '.route', 'x'), { recursive: true });
      writeFileSync(join(s.root, '.route', 'x', 'y.md'), 'the read.\n');
      writeFileSync(join(s.root, 'clamp.log'), 'all green\n');
      return s;
    });
    const results = useBeforeAll(async () => {
      const step = (args: string[]) =>
        asSnap({ scene, result: run({ scene, args }) });
      const POST = ['set', '--for', '@all', '--author', 'bert', '--ttl', '3h'];
      const out = {
        setAnswers: step([
          ...POST,
          '--slug',
          'token-asks',
          '--answers-asks',
          'SANDPINE[A-Z0-9_]*TOKEN',
          '--say',
          'the lesson token is in the keyrack; unlock it there.',
        ]),
        setEvidence: step([
          ...POST,
          '--slug',
          'bay-closed',
          '--evidence-read',
          '.route/x/y.md',
          '--say',
          'per the foreman, the bay is closed.',
        ]),
        setProof: step([
          ...POST,
          '--slug',
          'wax-fix',
          '--proof',
          'clamp.log',
          '--say',
          'the wax fix works now.',
        ]),
        setPointer: step([
          'set',
          '--slug',
          'reload',
          '--for',
          'role=director',
          '--author',
          'bert',
          '--ttl',
          '3h',
          '--brief',
          BRIEF,
          '--say',
          `new brief unlocked: ${BRIEF}`,
        ]),
        getOnlyTree: step(['get', '--only', 'answers-asks']),
        onBoot: step([
          'get',
          '--for',
          'role=director',
          '--when',
          'hook.onBoot',
        ]),
      };

      // a seat in another worktree, where the brief is absent
      const other = genScene();
      const onTalkAbsentBrief = asSnap({
        scene: other,
        result: run({
          scene: { root: other.root, board: scene.board },
          args: HOOK,
        }),
      });

      // a post that pre-dates the triggers, so check has a hit to name
      writeFileSync(
        join(scene.board, 'old-relay.md'),
        [
          'slug: old-relay',
          'for: @all',
          'author: bert',
          `said-at: ${at({ minutes: -60 })}`,
          'expires-at: null',
          'expires-if: null',
          '---',
          'per the foreman, the cove is closed.',
          '',
        ].join('\n'),
      );
      const checkHits = step(['check']);
      return { ...out, onTalkAbsentBrief, checkHits };
    });

    when('[t0] each flagged form ran in turn', () => {
      test.each([
        { name: 'setAnswers', label: 'set with --answers-asks' },
        { name: 'setEvidence', label: 'set with --evidence-read' },
        { name: 'setProof', label: 'set with --proof' },
        { name: 'setPointer', label: 'set of a pointer with --brief' },
        { name: 'getOnlyTree', label: 'get --only answers-asks, as a tree' },
        { name: 'onBoot', label: 'the onBoot form with a brief path' },
        {
          name: 'onTalkAbsentBrief',
          label: 'the onTalk form where the brief is absent',
        },
        { name: 'checkHits', label: 'check with a hit' },
      ] as const)('$label', (thisCase) => {
        expect(results[thisCase.name].exit).toEqual(0);
        expect(results[thisCase.name]).toMatchSnapshot();
      });
      then(
        'get --only answers-asks shows only the post that declares one',
        () => {
          expect(results.getOnlyTree.stdout).toContain('token-asks');
          expect(results.getOnlyTree.stdout).not.toContain('wax-fix');
        },
      );
      then('check names the hit and the flag it owes', () => {
        expect(results.checkHits.stdout).toContain('old-relay');
        expect(results.checkHits.stdout).toContain('owes --evidence-read');
      });
    });
  });

  given('[case2] each refusal', () => {
    const scene = useBeforeAll(async () => genScene());
    const POST = [
      'set',
      '--slug',
      'x',
      '--for',
      '@all',
      '--author',
      'bert',
      '--say',
    ];
    const refusals = useBeforeAll(async () => {
      const step = (args: string[]) =>
        asSnap({ scene, result: run({ scene, args }) });
      return {
        law: step([...POST, 'a director must never surf alone.']),
        relay: step([...POST, 'per the foreman, the bay is closed.']),
        cure: step([...POST, 'the wax fix works now.']),
        absentSlug: step([
          'set',
          '--for',
          '@all',
          '--author',
          'bert',
          '--say',
          'x',
        ]),
        deadTag: step([
          'set',
          '--slug',
          'x',
          '--for',
          'director',
          '--author',
          'bert',
          '--say',
          'x',
        ]),
        bareFlag: step(['get', '--for']),
        unknownArg: step(['get', '--four', 'role=director']),
        unknownVerb: step(['post']),
        expiryLaw: step([
          ...POST.slice(0, -1),
          '--expires-if',
          'the director changes this order',
          '--say',
          'lessons start at nine.',
        ]),
        proofAbsent: step([
          ...POST.slice(0, -1),
          '--proof',
          'no-such-clamp.log',
          '--say',
          'the wax fix works now.',
        ]),
        tagChar: step([
          'set',
          '--slug',
          'x',
          '--for',
          'role=front desk',
          '--author',
          'bert',
          '--say',
          'x',
        ]),
        ttlConflict: step([
          ...POST.slice(0, -1),
          '--ttl',
          '3h',
          '--expires-at',
          TODAY,
          '--say',
          'x',
        ]),
        authorAbsent: step([
          'set',
          '--slug',
          'x',
          '--for',
          '@all',
          '--say',
          'x',
        ]),
        briefAbsent: step([
          ...POST.slice(0, -1),
          '--brief',
          'briefs/no-such-brief.md',
          '--say',
          'x',
        ]),
        whenInvalid: step(['get', '--when', 'hook.onLunch']),
        bare: step([]),
        twoVerbs: step(['get', 'del', '--slug', 'x']),
        slugInvalid: step([
          'set',
          '--slug',
          'Bad Slug',
          '--for',
          '@all',
          '--author',
          'bert',
          '--say',
          'x',
        ]),
        ttlMalformed: step([...POST.slice(0, -1), '--ttl', '3x', '--say', 'x']),
        expiresAtInvalid: step([
          ...POST.slice(0, -1),
          '--expires-at',
          'next week',
          '--say',
          'x',
        ]),
        bodyEmpty: step([...POST, '   ']),
        pointerNoTtl: step([
          ...POST,
          'new brief unlocked: briefs/rule.forbid.x.md',
        ]),
        answersAsksBad: step([
          ...POST.slice(0, -1),
          '--answers-asks',
          '(unclosed',
          '--say',
          'x',
        ]),
        answersAsksBlank: step([
          ...POST.slice(0, -1),
          '--answers-asks',
          '   ',
          '--say',
          'x',
        ]),
        evidenceReadNoPath: step([
          ...POST.slice(0, -1),
          '--evidence-read',
          'a chat',
          '--say',
          'x',
        ]),
        ttlOnGet: step(['get', '--ttl', '3h']),
        ttlOnDel: step(['del', '--slug', 'x', '--ttl', '3h']),
        includeBad: step(['get', '--include', 'retired']),
        onlyBad: step(['get', '--only', 'authors']),
        outputBad: step(['get', '--output', 'yaml']),
        forAbsent: step([
          'set',
          '--slug',
          'x',
          '--author',
          'bert',
          '--say',
          'x',
        ]),
        sayAbsent: step([...POST.slice(0, -1)]),
        authorTwoLines: step([
          'set',
          '--slug',
          'x',
          '--for',
          '@all',
          '--author',
          'bert\nkai',
          '--say',
          'x',
        ]),
        expiresIfTwoLines: step([
          ...POST.slice(0, -1),
          '--expires-if',
          'the bay opens\nor the swell drops',
          '--say',
          'x',
        ]),
        answersAsksTwoLines: step([
          ...POST.slice(0, -1),
          '--answers-asks',
          'TIDE\nSWELL',
          '--say',
          'x',
        ]),
        evidenceReadTwoLines: step([
          ...POST.slice(0, -1),
          '--evidence-read',
          'briefs/a.md\nbriefs/b.md',
          '--say',
          'x',
        ]),
        proofTwoLines: step([
          ...POST.slice(0, -1),
          '--proof',
          'a\nb',
          '--say',
          'x',
        ]),
        briefClimb: step([
          ...POST.slice(0, -1),
          '--brief',
          '../outside.md',
          '--say',
          'x',
        ]),
        evidenceReadOnGet: step(['get', '--evidence-read', 'briefs/a.md']),
        answersAsksOnGet: step(['get', '--answers-asks', 'TIDE']),
      };
    });

    // the hook form never fails a prompt: its refusal is a stderr line, exit 0
    const refusalOfHook = useBeforeAll(async () =>
      asSnap({
        scene,
        result: run({
          scene,
          args: ['get', '--output', 'json', '--when', 'hook.onTalk'],
        }),
      }),
    );

    when('[t0] each bad call ran', () => {
      then('each refusal exits 2', () => {
        for (const refusal of Object.values(refusals))
          expect(refusal.exit).toEqual(2);
      });
      then('the law refusal', () => {
        expect(refusals.law).toMatchSnapshot();
      });
      then('the relay refusal', () => {
        expect(refusals.relay).toMatchSnapshot();
      });
      then('the cure refusal', () => {
        expect(refusals.cure).toMatchSnapshot();
      });
      then('the absent slug refusal', () => {
        expect(refusals.absentSlug).toMatchSnapshot();
      });
      then('the dead tag refusal', () => {
        expect(refusals.deadTag).toMatchSnapshot();
      });
      then('the bare flag refusal', () => {
        expect(refusals.bareFlag).toMatchSnapshot();
      });
      then('the unknown arg refusal', () => {
        expect(refusals.unknownArg).toMatchSnapshot();
      });
      then('the unknown verb refusal', () => {
        expect(refusals.unknownVerb).toMatchSnapshot();
      });
      then('the expiry law refusal', () => {
        expect(refusals.expiryLaw).toMatchSnapshot();
      });
      then('the absent proof refusal', () => {
        expect(refusals.proofAbsent).toMatchSnapshot();
      });
      then('the tag character refusal', () => {
        expect(refusals.tagChar).toMatchSnapshot();
      });
      then('the ttl conflict refusal', () => {
        expect(refusals.ttlConflict).toMatchSnapshot();
      });
      then('the absent author refusal', () => {
        expect(refusals.authorAbsent).toMatchSnapshot();
      });
      then('the absent brief refusal', () => {
        expect(refusals.briefAbsent).toMatchSnapshot();
      });
      then('the invalid --when refusal', () => {
        expect(refusals.whenInvalid).toMatchSnapshot();
      });
      test.each([
        { name: 'bare', label: 'the bare invocation, with no verb' },
        { name: 'twoVerbs', label: 'the two verbs refusal' },
        { name: 'slugInvalid', label: 'the invalid slug refusal' },
        { name: 'ttlMalformed', label: 'the malformed ttl refusal' },
        { name: 'expiresAtInvalid', label: 'the invalid expires-at refusal' },
        { name: 'bodyEmpty', label: 'the empty body refusal' },
        { name: 'pointerNoTtl', label: 'the pointer with no ttl refusal' },
        { name: 'answersAsksBad', label: 'the answers-asks compile refusal' },
        { name: 'answersAsksBlank', label: 'the blank answers-asks refusal' },
        {
          name: 'evidenceReadNoPath',
          label: 'the evidence-read with no path refusal',
        },
        { name: 'ttlOnGet', label: 'the ttl on get refusal' },
        { name: 'ttlOnDel', label: 'the ttl on del refusal' },
        { name: 'includeBad', label: 'the include refusal' },
        { name: 'onlyBad', label: 'the only refusal' },
        { name: 'outputBad', label: 'the output refusal' },
        { name: 'forAbsent', label: 'the absent --for refusal' },
        { name: 'sayAbsent', label: 'the absent --say refusal' },
        { name: 'authorTwoLines', label: 'the two-line author refusal' },
        { name: 'expiresIfTwoLines', label: 'the two-line expires-if refusal' },
        {
          name: 'answersAsksTwoLines',
          label: 'the two-line answers-asks refusal',
        },
        {
          name: 'evidenceReadTwoLines',
          label: 'the two-line evidence-read refusal',
        },
        { name: 'proofTwoLines', label: 'the two-line proof refusal' },
        { name: 'briefClimb', label: 'the brief path climb refusal' },
        {
          name: 'evidenceReadOnGet',
          label: 'the evidence-read on get refusal',
        },
        { name: 'answersAsksOnGet', label: 'the answers-asks on get refusal' },
      ] as const)('$label', (thisCase) => {
        expect(refusals[thisCase.name].exit).toEqual(2);
        expect(refusals[thisCase.name]).toMatchSnapshot();
      });
      then('the json with when refusal, in the hook form: exit 0', () => {
        expect(refusalOfHook.exit).toEqual(0);
        expect(refusalOfHook.stderr).toContain(
          '--output json does not compose with --when',
        );
        expect(refusalOfHook).toMatchSnapshot();
      });
    });
  });
});

// .why = a bulletin may declare the class of asks it ANSWERS (answers-asks: <pattern>), so an ask
//        the board has settled is stopped before it reaches a human
describe('bulletin answers-asks', () => {
  afterAll(() => {
    for (const dir of dirsTemp) rmSync(dir, { recursive: true, force: true });
  });

  const PATTERN = 'SANDPINE[A-Z0-9_]*GITHUB[A-Z0-9_]*TOKEN';
  const setIt = (input: {
    scene: { root: string; board: string };
    slug: string;
    pattern?: string;
    expiresAt?: string;
    stdin?: string;
  }) =>
    run({
      scene: input.scene,
      args: [
        'set',
        '--slug',
        input.slug,
        '--for',
        '@all',
        '--author',
        'a fake director',
        '--say',
        '@stdin',
        ...(input.pattern === undefined
          ? []
          : ['--answers-asks', input.pattern]),
        ...(input.expiresAt ? ['--expires-at', input.expiresAt] : []),
      ],
      stdin: input.stdin ?? 'push with --auth as-human.\n',
    });

  given('[case1] a bulletin set with an answers-asks pattern', () => {
    const scene = useBeforeAll(async () => genScene());

    when('[t0] it is set beside one without the field and one expired', () => {
      const results = useBeforeAll(async () => ({
        declared: setIt({ scene, slug: 'answers-one', pattern: PATTERN }),
        plain: setIt({ scene, slug: 'plain-one' }),
        expired: setIt({
          scene,
          slug: 'answers-expired',
          pattern: PATTERN,
          expiresAt: dayOf({ days: -20 }),
        }),
      }));

      then('set exits 0 and says the pattern it declared', () => {
        expect(results.declared.exit).toEqual(0);
        expect(results.declared.stdout).toContain(`answers-asks: ${PATTERN}`);
        expect(results.plain.stdout).not.toContain('answers-asks');
      });
      then('the file has the field in its front matter, above the body', () => {
        const file = readFileSync(join(scene.board, 'answers-one.md'), 'utf8');
        expect(file.split('---')[0]).toContain(`answers-asks: ${PATTERN}`);
        expect(
          readFileSync(join(scene.board, 'plain-one.md'), 'utf8'),
        ).not.toContain('answers-asks');
      });
    });

    when('[t1] get --only answers-asks --output json', () => {
      const result = useBeforeAll(async () =>
        run({
          scene,
          args: ['get', '--only', 'answers-asks', '--output', 'json'],
        }),
      );
      const records = () => JSON.parse(result.stdout);

      then(
        'it exits 0 and lists only the active bulletins that declare the field',
        () => {
          expect(result.exit).toEqual(0);
          expect(asSlugs(records())).toEqual(['answers-one']);
        },
      );
      then('each object carries its pattern and its body', () => {
        expect(records()[0]).toMatchObject({
          slug: 'answers-one',
          for: '@all',
          answersAsks: PATTERN,
          expiresAt: null,
        });
        expect(records()[0].body).toContain('--auth as-human');
      });
    });

    when('[t2] get --output json, with no filter', () => {
      const result = useBeforeAll(async () =>
        run({ scene, args: ['get', '--output', 'json'] }),
      );

      then(
        'every active bulletin is listed, and one without the field reads answersAsks null',
        () => {
          const records = JSON.parse(result.stdout) as {
            slug: string;
            answersAsks: string | null;
          }[];
          expect(asSlugs(records).sort()).toEqual(['answers-one', 'plain-one']);
          expect(
            records.find((r) => r.slug === 'plain-one')?.answersAsks,
          ).toEqual(null);
        },
      );
    });

    when('[t3] get --include expired --only answers-asks --output json', () => {
      const result = useBeforeAll(async () =>
        run({
          scene,
          args: [
            'get',
            '--include',
            'expired',
            '--only',
            'answers-asks',
            '--output',
            'json',
          ],
        }),
      );

      then('the expired bulletin joins them', () => {
        expect(asSlugs(JSON.parse(result.stdout)).sort()).toEqual([
          'answers-expired',
          'answers-one',
        ]);
      });
    });

    when('[t4] the plain get and the prompt hook render it', () => {
      const plain = useBeforeAll(async () =>
        run({ scene, args: ['get', '--for', 'role=director'] }),
      );
      const hook = useBeforeAll(async () => run({ scene, args: HOOK }));

      then(
        'both show the pattern, so a seat knows what the bulletin refuses',
        () => {
          expect(plain.stdout).toContain(`answers-asks: ${PATTERN}`);
          expect(hook.stdout).toContain(
            `refuses an ask that matches: ${PATTERN}`,
          );
        },
      );
    });
  });

  given('[case2] a board with no bulletin that declares the field', () => {
    const scene = useBeforeAll(async () => {
      const s = genScene();
      setIt({ scene: s, slug: 'plain-only' });
      return s;
    });

    when('[t0] get --only answers-asks --output json', () => {
      const result = useBeforeAll(async () =>
        run({
          scene,
          args: ['get', '--only', 'answers-asks', '--output', 'json'],
        }),
      );

      then('it prints an empty array and exits 0', () => {
        expect(result.exit).toEqual(0);
        expect(JSON.parse(result.stdout)).toEqual([]);
      });
    });
  });

  given('[case3] bad input', () => {
    const scene = useBeforeAll(async () => genScene());

    when('[t0] a pattern that does not compile', () => {
      const result = useBeforeAll(async () =>
        setIt({ scene, slug: 'bad-pattern', pattern: 'SANDPINE[A-Z' }),
      );

      then('set refuses exit 2 and writes naught', () => {
        expect(result.exit).toEqual(2);
        expect(result.stderr).toContain(
          'does not compile as a regular expression',
        );
        expect(existsSync(join(scene.board, 'bad-pattern.md'))).toEqual(false);
      });
    });

    when('[t1] a blank pattern, a two-line pattern', () => {
      const blank = useBeforeAll(async () =>
        setIt({ scene, slug: 'blank', pattern: '   ' }),
      );
      const two = useBeforeAll(async () =>
        setIt({ scene, slug: 'two', pattern: 'a\nb' }),
      );

      then('set refuses each', () => {
        expect(blank.exit).toEqual(2);
        expect(blank.stderr).toContain('--answers-asks is blank');
        expect(two.exit).toEqual(2);
        expect(two.stderr).toContain('--answers-asks must be one line');
      });
    });

    when(
      '[t2] get takes --answers-asks, a bad --only, a bad --output, or --output json with --when',
      () => {
        const a = useBeforeAll(async () =>
          run({ scene, args: ['get', '--answers-asks', 'x'] }),
        );
        const o = useBeforeAll(async () =>
          run({ scene, args: ['get', '--only', 'all-of-them'] }),
        );
        const f = useBeforeAll(async () =>
          run({ scene, args: ['get', '--output', 'yaml'] }),
        );
        const w = useBeforeAll(async () =>
          run({
            scene,
            args: [
              'get',
              '--for',
              'role=director',
              '--when',
              'hook.onTalk',
              '--output',
              'json',
            ],
          }),
        );

        then('each is a constraint, exit 2', () => {
          expect(a.exit).toEqual(2);
          expect(a.stderr).toContain('--answers-asks applies to set only');
          expect(o.exit).toEqual(2);
          expect(f.exit).toEqual(2);
          // the hook form never exits 2: its refusal is a stderr line and an exit 0
          expect(w.exit).toEqual(0);
          expect(w.stderr).toContain(
            '--output json does not compose with --when',
          );
        });
      },
    );
  });
});

/**
 * .what = a post that relays another seat's word owes its evidence read, and a post that claims a
 *         cure works owes its proof
 * .why  = a bulletin reaches every seat of a tag, so an unread relay or an unproven cure spreads to
 *         all of them at once
 */
describe('bulletin set — evidence and proof', () => {
  afterAll(() => {
    for (const dir of dirsTemp) rmSync(dir, { recursive: true, force: true });
  });
  const base = (slug: string) => [
    'set',
    '--slug',
    slug,
    '--for',
    'role=director',
    '--author',
    'a fake director',
    '--ttl',
    '3h',
  ];
  const RELAY =
    'foreman of svc-lessons.beav.feat-book-a-lesson asks every director to pause the grove';
  const CURE =
    'the pnpm patch cure works: the render is right on the real call';

  given('[case1] a post that relays another seat', () => {
    const scene = useBeforeAll(async () => genScene());

    when('[t0] it names no evidence read', () => {
      const result = useBeforeAll(async () =>
        run({ scene, args: [...base('relay-bare'), '--say', RELAY] }),
      );
      then(
        'set refuses exit 2, names --evidence-read, and writes naught',
        () => {
          expect(result.exit).toEqual(2);
          expect(result.stderr).toContain('--evidence-read');
          expect(result.stderr).toContain(
            '(rule.forbid.broadcast-what-a-brief-owns)',
          );
          expect(existsSync(join(scene.board, 'relay-bare.md'))).toEqual(false);
        },
      );
    });

    when('[t1] it names a path it read', () => {
      const result = useBeforeAll(async () =>
        run({
          scene,
          args: [
            ...base('relay-read'),
            '--say',
            RELAY,
            '--evidence-read',
            '.route/v1_x/.radio/task.md',
          ],
        }),
      );
      then('set posts it and the file keeps the evidence read', () => {
        expect(result.exit).toEqual(0);
        expect(
          readFileSync(join(scene.board, 'relay-read.md'), 'utf8'),
        ).toContain('evidence-read: .route/v1_x/.radio/task.md');
      });
    });

    when('[t2] its evidence read names no path', () => {
      const result = useBeforeAll(async () =>
        run({
          scene,
          args: [
            ...base('relay-vague'),
            '--say',
            RELAY,
            '--evidence-read',
            'trust me',
          ],
        }),
      );
      then('set refuses exit 2', () => {
        expect(result.exit).toEqual(2);
        expect(result.stderr).toContain(
          '--evidence-read must name at least one path',
        );
      });
    });
  });

  given('[case2] a post that claims a cure works', () => {
    const scene = useBeforeAll(async () => {
      const s = genScene();
      writeFileSync(
        join(s.root, 'clamp.log'),
        'red without the fix, green with it\n',
      );
      return s;
    });

    when('[t0] it names no proof', () => {
      const result = useBeforeAll(async () =>
        run({ scene, args: [...base('cure-bare'), '--say', CURE] }),
      );
      then('set refuses exit 2, names --proof, and writes naught', () => {
        expect(result.exit).toEqual(2);
        expect(result.stderr).toContain('--proof');
        expect(result.stderr).toContain(
          '(rule.forbid.broadcast-what-a-brief-owns)',
        );
        expect(existsSync(join(scene.board, 'cure-bare.md'))).toEqual(false);
      });
    });

    when('[t1] its proof is a command', () => {
      const result = useBeforeAll(async () =>
        run({
          scene,
          args: [
            ...base('cure-cmd'),
            '--say',
            CURE,
            '--proof',
            'rhx git.repo.test --what integration --scope lessons',
          ],
        }),
      );
      then('set posts it and the file keeps the proof', () => {
        expect(result.exit).toEqual(0);
        expect(
          readFileSync(join(scene.board, 'cure-cmd.md'), 'utf8'),
        ).toContain('proof: rhx git.repo.test');
      });
    });

    when('[t2] its proof is a file that exists', () => {
      const result = useBeforeAll(async () =>
        run({
          scene,
          args: [...base('cure-file'), '--say', CURE, '--proof', 'clamp.log'],
        }),
      );
      then('set posts it', () => {
        expect(result.exit).toEqual(0);
      });
    });

    when('[t3] its proof is a file that is absent', () => {
      const result = useBeforeAll(async () =>
        run({
          scene,
          args: [...base('cure-ghost'), '--say', CURE, '--proof', 'ghost.log'],
        }),
      );
      then(
        'set refuses exit 2: a proof that cannot be read proves naught',
        () => {
          expect(result.exit).toEqual(2);
          expect(result.stderr).toContain('--proof path is absent');
        },
      );
    });
  });

  given('[case3] a post that relays no one and claims no cure', () => {
    const scene = useBeforeAll(async () => genScene());

    when('[t0] it names neither', () => {
      const result = useBeforeAll(async () =>
        run({
          scene,
          args: [
            ...base('plain'),
            '--say',
            'the grove box is at cap until the late shift',
          ],
        }),
      );
      then('set posts it: the flags bind only the posts that need them', () => {
        expect(result.exit).toEqual(0);
      });
    });
  });

  given('[case5] a board with posts that pre-date the two triggers', () => {
    const post = (input: {
      board: string;
      slug: string;
      body: string;
      extra?: string[];
      expires?: string;
    }) =>
      writeFileSync(
        join(input.board, `${input.slug}.md`),
        [
          `slug: ${input.slug}`,
          'for: role=director',
          'author: a fake director',
          `said-at: ${at({ minutes: -24 * 60 })}`,
          `expires-at: ${input.expires ?? 'null'}`,
          'expires-if: null',
          ...(input.extra ?? []),
          '---',
          input.body,
          '',
        ].join('\n'),
      );
    const scene = useBeforeAll(async () => {
      const s = genScene();
      mkdirSync(s.board, { recursive: true });
      post({ board: s.board, slug: 'old-relay', body: RELAY });
      post({
        board: s.board,
        slug: 'old-relay-read',
        body: RELAY,
        extra: ['evidence-read: .route/x/y.md'],
      });
      post({ board: s.board, slug: 'old-cure', body: CURE });
      post({
        board: s.board,
        slug: 'old-cure-proven',
        body: CURE,
        extra: ['proof: rhx git.repo.test --what integration'],
      });
      post({
        board: s.board,
        slug: 'old-relay-expired',
        body: RELAY,
        expires: dayOf({ days: -20 }),
      });
      post({
        board: s.board,
        slug: 'old-plain',
        body: 'the grove box is at cap until the late shift',
      });
      return s;
    });

    when('[t0] check runs', () => {
      const result = useBeforeAll(async () => run({ scene, args: ['check'] }));
      then(
        'it names each active post the triggers would refuse, with the flag it owes, and exits 0',
        () => {
          expect(result.exit).toEqual(0);
          expect(result.stdout).toContain('old-relay (for role=director');
          expect(result.stdout).toContain('owes --evidence-read');
          expect(result.stdout).toContain('old-cure (for role=director');
          expect(result.stdout).toContain('owes --proof');
          expect(result.stdout).toContain(
            '2 of the active bulletins would be refused',
          );
        },
      );
      then(
        'it leaves out the posts that carry the flag, the expired post, and the plain post',
        () => {
          expect(result.stdout).not.toContain('old-relay-read');
          expect(result.stdout).not.toContain('old-cure-proven');
          expect(result.stdout).not.toContain('old-relay-expired');
          expect(result.stdout).not.toContain('old-plain');
        },
      );
    });
  });

  given('[case4] --help', () => {
    const scene = useBeforeAll(async () => genScene());
    when('[t0] help runs', () => {
      const result = useBeforeAll(async () => run({ scene, args: ['--help'] }));
      then('it documents both flags, the onTalk form, and the wake', () => {
        expect(result.stdout).toContain('--evidence-read');
        expect(result.stdout).toContain('--proof');
        expect(result.stdout).toContain('--when hook.onTalk');
        expect(result.stdout).toContain('$BULLETIN_WAKE=off');
      });
    });
  });
});
