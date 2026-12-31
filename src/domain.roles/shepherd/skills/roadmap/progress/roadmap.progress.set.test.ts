import * as path from 'path';
import { getError, given, then, when } from 'test-fns';

// the module is plain js, since the shell skill runs it with node and no build
// eslint-disable-next-line @typescript-eslint/no-require-imports
const progressSet = require(path.join(__dirname, 'roadmap.progress.set.js'));

const BRANCH = 'beav/feat-lesson-reminders';
const ROUTE = '.behavior/v2026_12_01.feat-lesson-reminders';
const FILES = [
  `${ROUTE}/0.wish.md`,
  `${ROUTE}/1.vision.stone`,
  `${ROUTE}/3.3.1.blueprint.product.stone`,
  `${ROUTE}/5.1.execution.stone`,
  `${ROUTE}/.route/.bind.beav.feat-lesson-reminders.flag`,
  `${ROUTE}/.route/passage.jsonl`,
  `${ROUTE}/appendix/old.stone`,
];
const FILES_UNBOUND = FILES.filter((f) => !f.includes('.bind'));

// the route status read from a file list and the lines of its passage record
const getRouteStatus = (
  input: { files?: string[]; passage?: string[]; branch?: string } = {},
) =>
  progressSet.asRouteStatus({
    files: input.files ?? FILES,
    readFile: (rel: string) =>
      rel === `${ROUTE}/.route/passage.jsonl` && input.passage
        ? input.passage.join('\n')
        : null,
    branch: input.branch ?? BRANCH,
  });

describe('roadmap.progress.set.js', () => {
  given('[case1] a branch and the files of its tree', () => {
    when('[t0] its route has a bind flag', () => {
      then('a slash in the branch reads as a dot in the flag', () => {
        expect(progressSet.asBindFlagName(BRANCH)).toEqual(
          '.bind.beav.feat-lesson-reminders.flag',
        );
      });

      then('a flag in the .bind/ dir shape finds its route too', () => {
        const out = getRouteStatus({
          files: [
            ...FILES_UNBOUND,
            `${ROUTE}/.bind/beav.feat-lesson-reminders.flag`,
            '.behavior/v2026_09_01.old/.bind/casey.y.flag',
          ],
        });
        expect(out).toMatchObject({
          found: true,
          route: 'v2026_12_01.feat-lesson-reminders',
          total: 3,
        });
      });
    });

    when('[t1] it has no bind flag', () => {
      then('the one route dir named for the branch is the route', () => {
        expect(getRouteStatus({ files: FILES_UNBOUND })).toMatchObject({
          found: true,
          route: 'v2026_12_01.feat-lesson-reminders',
        });
      });

      then('two route dirs named for it are not found, never a guess', () => {
        const out = getRouteStatus({
          files: [
            ...FILES_UNBOUND,
            '.behavior/v2026_12_02.feat-lesson-reminders/1.vision.stone',
          ],
        });
        expect(out.found).toEqual(false);
        expect(out.why).toContain('2 route dirs');
      });

      then('none named for it is not found, with the flag named', () => {
        const out = getRouteStatus({ branch: 'beav/other' });
        expect(out.found).toEqual(false);
        expect(out.why).toContain('.bind.beav.other.flag');
      });
    });
  });

  given('[case2] the passage record of a route', () => {
    when('[t0] there is none yet', () => {
      then('it is at its first stone, and only top-level stones count', () => {
        expect(getRouteStatus()).toMatchObject({
          stone: '1.vision',
          status: 'not begun',
          passed: 0,
          total: 3,
        });
      });
    });

    when('[t1] a stone has passed and the next arrived', () => {
      then('the latest status per stone wins', () => {
        expect(
          getRouteStatus({
            passage: [
              '{"stone":"1.vision","status":"arrived"}',
              '{"stone":"1.vision","status":"passed"}',
              '{"stone":"3.3.1.blueprint.product","status":"arrived"}',
              '',
            ],
          }),
        ).toMatchObject({
          stone: '3.3.1.blueprint.product',
          status: 'arrived',
          passed: 1,
          lastEvent: '3.3.1.blueprint.product: arrived',
        });
      });
    });

    when('[t2] review events follow a block', () => {
      then('they never set the status; the block keeps its reason', () => {
        expect(
          getRouteStatus({
            passage: [
              '{"stone":"1.vision","status":"arrived","reason":"entered guard reviews"}',
              '{"stone":"1.vision","status":"blocked","blocker":"approval","reason":"wait for human approval"}',
              '{"stone":"1.vision","status":"conceded","reviewer":"x","about":"nitpick.1"}',
              '{"stone":"1.vision","status":"absorbed","reason":"absorbed review.peer: x"}',
            ],
          }),
        ).toMatchObject({
          stone: '1.vision',
          status: 'blocked: wait for human approval',
          lastEvent: '1.vision: blocked',
        });
      });
    });

    when('[t3] a stamp sits beside the stone', () => {
      then('it reads as approved, not yet passed', () => {
        expect(
          getRouteStatus({
            files: [...FILES, `${ROUTE}/1.vision.stamp`],
            passage: [
              '{"stone":"1.vision","status":"blocked","blocker":"approval","reason":"wait for human approval"}',
            ],
          }),
        ).toMatchObject({
          stone: '1.vision',
          status: 'approved, not yet passed',
        });
      });
    });

    when('[t4] every stone has passed', () => {
      then('the route is complete, at no stone', () => {
        expect(
          getRouteStatus({
            passage: [
              '{"stone":"1.vision","status":"passed"}',
              '{"stone":"3.3.1.blueprint.product","status":"passed"}',
              '{"stone":"5.1.execution","status":"passed"}',
            ],
          }),
        ).toMatchObject({ stone: null, status: 'route complete', passed: 3 });
      });
    });

    when('[t6] the route has no stone yet', () => {
      then('it says so, and never reads as complete', () => {
        const files = FILES.filter(
          (f) => !f.endsWith('.stone') || f.includes('/appendix/'),
        );
        expect(getRouteStatus({ files })).toMatchObject({
          stone: null,
          status: 'no stone in its route yet',
          passed: 0,
          total: 0,
        });
      });
    });

    when('[t5] it is listed, yet its read is refused', () => {
      const readFile = () => {
        throw new Error('fatal: could not fetch from promisor remote');
      };

      then('it throws, and never reads as a route not begun', async () => {
        const error = await getError(async () =>
          progressSet.asRouteStatus({ files: FILES, readFile, branch: BRANCH }),
        );
        expect(error.message).toContain('could not fetch');
      });

      then('a record the list lacks is never asked for', () => {
        const files = FILES.filter((f) => !f.endsWith('passage.jsonl'));
        expect(
          progressSet.asRouteStatus({ files, readFile, branch: BRANCH }),
        ).toMatchObject({ stone: '1.vision', status: 'not begun', passed: 0 });
      });
    });

    when('[t7] a line of it is torn', () => {
      for (const torn of ['<<<<<<< HEAD', '{"stone":"1.vis', 'null'])
        then(`${torn} is refused by its line, never skipped`, async () => {
          const error = await getError(async () =>
            getRouteStatus({
              passage: ['{"stone":"1.vision","status":"arrived"}', '', torn],
            }),
          );
          expect(error.message).toEqual(
            `line 3 of ${ROUTE}/.route/passage.jsonl is torn. fix: ask its crew to repair it`,
          );
          // its caller keeps the prior read over it, as over a refused file
          expect(progressSet.isChildFault(error)).toEqual(true);
        });
    });
  });

  given('[case3] a pull, as gh lists it', () => {
    const CHECK_GREEN = {
      name: 'types',
      status: 'COMPLETED',
      conclusion: 'SUCCESS',
    };
    const CHECK_RED = { name: 'lint', conclusion: 'FAILURE' };
    const CHECK_OUT = { name: 'unit', status: 'IN_PROGRESS', conclusion: '' };
    const TEST_CASES = [
      { given: {}, expect: 'ready for review' },
      {
        given: { reviewDecision: 'CHANGES_REQUESTED' },
        expect: 'changes asked',
      },
      { given: { reviewDecision: 'APPROVED' }, expect: 'approved' },
      { given: { isDraft: true }, expect: 'draft' },
      { given: { state: 'MERGED' }, expect: 'merged' },
      { given: { state: 'CLOSED' }, expect: 'closed' },
      {
        given: {
          reviewDecision: 'APPROVED',
          statusCheckRollup: [CHECK_RED, CHECK_GREEN],
        },
        expect: 'checks red (1 of 2)',
      },
      {
        given: { statusCheckRollup: [CHECK_OUT, CHECK_GREEN] },
        expect: 'checks run (1 of 2 out)',
      },
    ];

    when('[t0] its status is read', () => {
      for (const thisCase of TEST_CASES)
        then(`${JSON.stringify(thisCase.given)} reads one way`, () => {
          const out = progressSet.asPullStatus({
            pull: {
              number: 21,
              url: 'u',
              state: 'OPEN',
              isDraft: false,
              reviewDecision: '',
              statusCheckRollup: [CHECK_GREEN],
              ...thisCase.given,
            },
          });
          expect(out).toMatchObject({ number: 21, status: thisCase.expect });
        });

      then('no pull reads as none', () => {
        expect(progressSet.asPullStatus({ pull: null })).toEqual(null);
      });
    });

    when('[t1] gh refused the list', () => {
      then('it is flagged refused, so the prior record is kept', () => {
        const out = progressSet.getTreePullStatus({
          repoPulls: { pulls: null, fault: 'gh: not logged in' },
          branch: BRANCH,
        });
        expect(out).toMatchObject({ refused: true, found: false });
        expect(out.why).toContain('gh: not logged in');
      });
    });

    when('[t2] the list has no pull for the branch', () => {
      then('it is absent, never refused', () => {
        expect(
          progressSet.getTreePullStatus({
            repoPulls: { pulls: [], fault: null },
            branch: BRANCH,
          }),
        ).toEqual({ found: false, why: 'no pull yet' });
      });
    });
  });

  given('[case4] a read of origin', () => {
    when('[t0] it is refused', () => {
      then('a tls timeout is a transient fault', () => {
        expect(
          progressSet.isTransientReadFault('net/http: TLS handshake timeout'),
        ).toEqual(true);
      });

      then('a 404 is a fact about the branch', () => {
        expect(
          progressSet.isTransientReadFault('gh: Not Found (HTTP 404)'),
        ).toEqual(false);
      });

      then('a failed child call is a fault to keep a prior read over', () => {
        for (const fault of [
          { status: 128 },
          { signal: 'SIGTERM', status: null },
          { code: 'ENOENT' },
        ])
          expect(
            progressSet.isChildFault(Object.assign(new Error('x'), fault)),
          ).toEqual(true);
        expect(progressSet.isChildFault(new TypeError('x'))).toEqual(false);
      });
    });

    when('[t1] ls-remote answers', () => {
      then('it reads one head per branch; a tag or blank is skipped', () => {
        expect(
          progressSet.asHeadsFromLsRemote(
            [
              `${'a'.repeat(40)}\trefs/heads/main`,
              `${'b'.repeat(40)}\trefs/heads/beav/feat-board-rentals`,
              `${'c'.repeat(40)}\trefs/tags/v1.0.0`,
              '',
            ].join('\n'),
          ),
        ).toEqual({
          main: 'a'.repeat(40),
          'beav/feat-board-rentals': 'b'.repeat(40),
        });
      });
    });
  });

  given('[case6] a throw from the render of a seat line', () => {
    const DIR = '/tmp/lessons';
    // as helpful-errors shapes it: the first words and the metadata sit at `original`
    const asDesignedError = (metadata: Record<string, unknown>) =>
      Object.assign(new Error('its record is torn\n\n{}'), {
        original: { message: 'its record is torn', metadata },
      });

    when('[t0] it is sorted: one route unread, or a defect of ours', () => {
      const TEST_CASES = [
        {
          of: 'an error bhrain designed',
          error: asDesignedError({}),
          is: true,
        },
        { of: 'a line that is no json', error: new SyntaxError('x'), is: true },
        {
          of: 'a refused file read',
          error: Object.assign(new Error('x'), { code: 'EACCES' }),
          is: true,
        },
        { of: 'a type error', error: new TypeError('x'), is: false },
        { of: 'a bare error', error: new Error('x'), is: false },
      ];
      for (const thisCase of TEST_CASES)
        then(`${thisCase.of} reads as ${thisCase.is}`, () => {
          expect(progressSet.isSeatLineFault(thisCase.error)).toEqual(
            thisCase.is,
          );
        });
    });

    when('[t1] it is put in words', () => {
      const asWords = (e: Error): string =>
        progressSet.asSeatLineFault({ e, dir: DIR });

      then('a torn record names its line, its file, and the fix', () => {
        expect(
          asWords(
            asDesignedError({
              passagePath: `${DIR}/${ROUTE}/.route/passage.jsonl`,
              lineNumber: 7,
            }),
          ),
        ).toEqual(
          `its record is torn. fix: ask its crew to repair line 7 of ${ROUTE}/.route/passage.jsonl`,
        );
      });

      then('a designed error with no file still names a fix', () => {
        expect(asWords(asDesignedError({}))).toEqual(
          "its record is torn. fix: ask its crew to repair the route's record",
        );
      });

      then('any other names its path within the tree of the crew', () => {
        expect(
          asWords(new Error(`EACCES: open '${DIR}/${ROUTE}/1.vision.stone'`)),
        ).toEqual(`EACCES: open '${ROUTE}/1.vision.stone'`);
      });
    });
  });

  given('[case5] a new version of the content to post', () => {
    when('[t0] its meta is written', () => {
      then('its asOf and its version are of the day of the read', () => {
        expect(
          progressSet.asMetaPosted({
            meta: {
              version: 'v2026.12.03.n039',
              asOf: '2026-12-03',
              built: '2026-12-03',
            },
            iteration: 40,
            today: '2026-12-04',
          }),
        ).toEqual({
          version: 'v2026.12.04.n040',
          asOf: '2026-12-04',
          built: '2026-12-03',
        });
      });
    });
  });

  given('[case6] a read where naught moved', () => {
    const READ = { route: { stone: '1.vision' } };
    const SKIPPED = { skip: 'no tree declared' };
    const FAULTED = { route: { stone: '1.vision' }, fault: 'heads unread' };
    const isDue = (input: { asOf?: string; results: object[] }): boolean =>
      progressSet.isDayPostDue({
        meta: { asOf: input.asOf },
        results: input.results,
        today: '2026-12-04',
      });

    when('[t0] its last post is of a prior day', () => {
      then('a post is due, so a quiet fleet never reads as stale', () => {
        expect(isDue({ asOf: '2026-12-03', results: [READ, SKIPPED] })).toEqual(
          true,
        );
      });

      then('none is due over a fault, so a stale post stays true', () => {
        expect(isDue({ asOf: '2026-12-03', results: [READ, FAULTED] })).toEqual(
          false,
        );
      });

      then('none is due where no tree was read', () => {
        expect(isDue({ asOf: '2026-12-03', results: [SKIPPED] })).toEqual(
          false,
        );
      });
    });

    when('[t1] its last post is of today, or never was', () => {
      then('none is due', () => {
        expect(isDue({ asOf: '2026-12-04', results: [READ] })).toEqual(false);
        expect(isDue({ results: [READ] })).toEqual(false);
      });
    });
  });
});
