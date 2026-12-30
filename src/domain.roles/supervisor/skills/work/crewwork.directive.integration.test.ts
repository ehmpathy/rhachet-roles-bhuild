/**
 * .what = clamps on the directive record: which budget a crew bills
 *
 * .why  = the grove's stow sweep bills each live brain by this record, so a
 *         record on the wrong box, or with the wrong org, bills the wrong bound
 *         (vision case 14b, case 9). every case runs against the harness's
 *         private CREWWORK_DIR; the remote arm runs through an ssh fake that
 *         executes the composed command locally, so the quote path is real and
 *         no grove is reached
 */
import { given, then, useBeforeAll, when } from 'test-fns';

import { tempDirs } from '../../../.test/tempDirs';
import { runCrew } from './work.harness';

afterAll(() => tempDirs.delAll());

/**
 * .what = an ssh fake: drop the flags, record the host, run the command here
 * .why  = the remote arm owes one property — a command that survives the
 *         quote trip intact. a fake that runs it locally proves that, and the
 *         record proves which host was asked
 */
const FAKE_SSH = [
  'ssh() {',
  '  while [[ "${1:-}" == -* ]]; do [[ "$1" == -o ]] && shift; shift; done',
  '  __rec "ssh $1"; shift',
  '  bash -c "$*"',
  '}',
].join('\n');

/** .what = print the record file, so a clamp reads what landed on disk */
const CAT_RECORD = (tree: string) =>
  `echo "__RECORD__=$(cat "$CREWWORK_DIR/directives/${tree}.json" 2>/dev/null | jq -c .)"`;

/** .what = hide a private temp path a render carries, so a snapshot is stable */
const asMasked = (text: string): string =>
  text.replace(/\/(?:tmp|var|home)\/[^\s'"]*/g, '<tmp>');

/** .what = a render without the record echo the clamp appends */
const asRender = (stdout: string): string =>
  asMasked(
    stdout
      .split('\n')
      .filter((line) => !line.startsWith('__RECORD__='))
      .join('\n'),
  );

/** .what = the json a CAT_RECORD line printed, or null */
const asRecord = (stdout: string): unknown => {
  const found = stdout.match(/__RECORD__=(.*)/);
  return found && found[1] ? JSON.parse(found[1]) : null;
};

describe('crewwork.directive', () => {
  given('[case1] a crew with no directive record on its grove', () => {
    when('[t0] it is moved with no --org', () => {
      const result = useBeforeAll(async () =>
        runCrew({
          command:
            'crew.directive set --tree svc-lessons.beav.fix-queue --directive book-a-lesson',
        }),
      );
      then('it refuses with exit 2: the org it falls to is unknown', () => {
        expect(result.exit).toEqual(2);
        expect(result.stderr).toContain('no org is recorded');
        expect(result.stderr).toContain('--org <org>');
        expect(asMasked(result.stderr)).toMatchSnapshot();
      });
    });

    when('[t1] it is moved with --org', () => {
      const result = useBeforeAll(async () =>
        runCrew({
          command: [
            'crew.directive set --tree svc-lessons_beav_fix-queue --directive book-a-lesson --org sandpine',
            CAT_RECORD('svc-lessons.beav.fix-queue'),
          ].join('\n'),
        }),
      );
      then('it lands under the canonical tree name, with no timestamp', () => {
        expect(result.exit).toEqual(0);
        expect(asRecord(result.stdout)).toEqual({
          tree: 'svc-lessons.beav.fix-queue',
          org: 'sandpine',
          directive: 'book-a-lesson',
        });
      });
      then('the render names was and now', () => {
        expect(result.stdout).toContain('was: none recorded');
        expect(result.stdout).toContain(
          'now: directive:book-a-lesson · billed from the next stow tick',
        );
        expect(asRender(result.stdout)).toMatchSnapshot();
      });
    });
  });

  given('[case2] a crew sprouted under its org', () => {
    const seed =
      '__crew_directive_set svc-lessons.beav.fix-queue "" sandpine "" >/dev/null';

    when(
      '[t0] it is moved to a directive, then moved again the same way',
      () => {
        const result = useBeforeAll(async () =>
          runCrew({
            command: [
              seed,
              'crew.directive set --tree svc-lessons.beav.fix-queue --directive book-a-lesson',
              'echo ---',
              'crew.directive set --tree svc-lessons.beav.fix-queue --directive book-a-lesson',
            ].join('\n'),
          }),
        );
        then(
          'the first move reads the org off the record and bills the directive',
          () => {
            const [first] = result.stdout.split('---');
            expect(first).toContain('was: org:sandpine · directiveless');
            expect(first).toContain('now: directive:book-a-lesson');
            expect(asMasked(first as string)).toMatchSnapshot();
          },
        );
        then('the second move changes naught', () => {
          const [, second] = result.stdout.split('---');
          expect(second).toContain('· unchanged');
          expect(result.exit).toEqual(0);
          expect(
            asMasked((second as string).replace(/^\s*/, '')),
          ).toMatchSnapshot();
        });
      },
    );

    when('[t1] it is moved back to none', () => {
      const result = useBeforeAll(async () =>
        runCrew({
          command: [
            '__crew_directive_set svc-lessons.beav.fix-queue "" sandpine book-a-lesson >/dev/null',
            'crew.directive set --tree svc-lessons.beav.fix-queue --directive none',
            CAT_RECORD('svc-lessons.beav.fix-queue'),
          ].join('\n'),
        }),
      );
      then('the directive is null, and the crew bills its org', () => {
        expect(result.exit).toEqual(0);
        expect(asRecord(result.stdout)).toEqual({
          tree: 'svc-lessons.beav.fix-queue',
          org: 'sandpine',
          directive: null,
        });
        expect(result.stdout).toContain('now: org:sandpine · directiveless');
      });
    });

    when('[t2] it is read', () => {
      const result = useBeforeAll(async () =>
        runCrew({
          command: [
            seed,
            'crew.directive get --tree svc-lessons.beav.fix-queue',
          ].join('\n'),
        }),
      );
      then('it names the bound it bills, and no grove for a local crew', () => {
        expect(result.exit).toEqual(0);
        expect(result.stdout).not.toContain('grove:');
        expect(result.stdout).toContain('bills: org:sandpine · directiveless');
        expect(asMasked(result.stdout)).toMatchSnapshot();
      });
    });
  });

  given('[case3] a crew on a remote grove, per the ledger', () => {
    when('[t0] it is moved', () => {
      const result = useBeforeAll(async () =>
        runCrew({
          ledger: [
            { tree: 'svc-lessons.beav.fix-queue', grove: 'cloud://grove-1' },
          ],
          command: [
            FAKE_SSH,
            "crew.directive set --tree svc-lessons.beav.fix-queue --directive 'book-a-lesson' --org sandpine",
            CAT_RECORD('svc-lessons.beav.fix-queue'),
          ].join('\n'),
        }),
      );
      then(
        'the record is written through ssh to that grove, never this box',
        () => {
          expect(result.exit).toEqual(0);
          const hosts = result.calls.filter((c) => c.startsWith('ssh '));
          expect(hosts.length).toBeGreaterThan(0);
          expect(hosts.every((c) => c.includes('grove-1'))).toEqual(true);
          expect(result.stdout).toContain('grove: cloud://grove-1');
          expect(asRender(result.stdout)).toMatchSnapshot();
        },
      );
      then('the quote trip leaves the record intact', () => {
        expect(asRecord(result.stdout)).toEqual({
          tree: 'svc-lessons.beav.fix-queue',
          org: 'sandpine',
          directive: 'book-a-lesson',
        });
      });
    });
  });

  given('[case7] a crew on a grove that no ssh reaches', () => {
    when('[t0] it is read, over the real ssh, with no fake', () => {
      const result = useBeforeAll(async () =>
        runCrew({
          ledger: [
            {
              tree: 'svc-lessons.beav.fix-queue',
              grove: 'cloud://grove-unreachable.invalid',
            },
          ],
          command: 'crew.directive get --tree svc-lessons.beav.fix-queue',
        }),
      );
      then('it fails loud with exit 1 and bills no bound', () => {
        expect(result.exit).toEqual(1);
        expect(result.stderr).toContain('MalfunctionError');
        expect(result.stderr).toContain('could not be read on');
        expect(result.stderr).toContain('grove-unreachable.invalid');
        expect(result.stdout).not.toContain('bills:');
      });
    });
  });

  given('[case5] the budget lines of a sprout render', () => {
    when('[t0] --why names a directive', () => {
      const result = useBeforeAll(async () =>
        runCrew({
          command: '__crew_directive_budget_lines book-a-lesson sandpine',
        }),
      );
      then('the crew bills that directive', () => {
        expect(result.stdout).toContain(
          '   ├─ budget: directive:book-a-lesson',
        );
        expect(result.stdout).not.toContain('directiveless');
        expect(result.stdout).toMatchSnapshot();
      });
    });

    when('[t1] --why is absent', () => {
      const result = useBeforeAll(async () =>
        runCrew({ command: '__crew_directive_budget_lines "" sandpine' }),
      );
      then('the crew bills its org, and the line names the way out', () => {
        expect(result.stdout).toContain('budget: org:sandpine · directiveless');
        expect(result.stdout).toContain('sprout with --why <directive>');
        expect(result.stdout).toMatchSnapshot();
      });
    });
  });

  given('[case6] a directive record that jq cannot read', () => {
    when('[t0] it is read', () => {
      const result = useBeforeAll(async () =>
        runCrew({
          command: [
            'mkdir -p "$CREWWORK_DIR/directives"',
            'printf "{ not json" >"$CREWWORK_DIR/directives/svc-lessons.beav.fix-queue.json"',
            'crew.directive get --tree svc-lessons.beav.fix-queue',
          ].join('\n'),
        }),
      );
      then('it exits 1 as a malfunction, never as no record', () => {
        expect(result.exit).toEqual(1);
        expect(result.stderr).toContain('💥 MalfunctionError:');
        expect(result.stderr).toContain('could not be read');
        expect(result.stdout).not.toContain('none recorded');
        expect(asMasked(result.stderr)).toMatchSnapshot();
      });
    });
  });

  given('[case4] input the verb refuses', () => {
    const cases = [
      { command: 'crew.directive', says: 'a verb is owed' },
      { command: 'crew.directive set --directive x', says: '--tree is owed' },
      { command: 'crew.directive set --tree t', says: '--directive is owed' },
      {
        command: "crew.directive set --tree t --directive 'Book A Lesson'",
        says: 'is not a slug',
      },
      {
        command: 'crew.directive get --tree t --zzz 1',
        says: 'unknown argument',
      },
    ];
    when('[t0] each refused shape is tried', () => {
      const scene = useBeforeAll(async () => ({
        results: cases.map((c) => ({
          c,
          ran: runCrew({ command: c.command }),
        })),
      }));
      then('each exits 2 with a ConstraintError that names a fix', () => {
        expect(
          scene.results.map(({ c, ran }) => ({
            command: c.command,
            exit: ran.exit,
            says: ran.stderr.includes(c.says),
            fix: ran.stderr.includes('fix:'),
          })),
        ).toEqual(
          cases.map((c) => ({
            command: c.command,
            exit: 2,
            says: true,
            fix: true,
          })),
        );
        expect(
          scene.results.map(({ c, ran }) => ({
            command: c.command,
            stderr: asMasked(ran.stderr),
          })),
        ).toMatchSnapshot();
      });
    });
  });
});
