/**
 * .what = clamps on the shield flags the grove's stow sweep reads:
 *         👀 eyes, 🔥 fire, ⚡ urgent — and ⭐ alone, which is no shield
 *
 * .note = a PART of the `ecowork.db` suite. the suite's shared fixtures, and
 *         its account of what it runs against and why, live in
 *         ecowork.harness.ts.
 */
import { spawnSync } from 'child_process';
import { MalfunctionError } from 'helpful-errors';
import { given, then, useThen, when } from 'test-fns';

import { tempDirs } from '../../../.test/tempDirs';
import { genDbPath, PATH_ECOWORK_SH } from './ecowork.harness';

afterAll(() => tempDirs.delAll());

/**
 * .what = one private db and a caller bound to it, per given
 * .why  = `asHuman` stands in for a terminal; spawnSync has none, so the
 *         --eyes guard reads a clone unless the env says otherwise
 */
const genCaller = (input: { slug: string }) => {
  const db = genDbPath({ slug: input.slug });
  return (cmd: string, options: { asHuman: boolean } = { asHuman: true }) => {
    const ran = spawnSync(
      'bash',
      ['-c', `source '${PATH_ECOWORK_SH}'\n${cmd}`],
      {
        env: {
          ...process.env,
          ECOWORK_DB: db,
          __I_AM_HUMAN: options.asHuman ? 'true' : '',
        },
        timeout: 30_000,
      },
    );
    return {
      status: ran.status,
      stdout: ran.stdout.toString(),
      stderr: ran.stderr.toString(),
    };
  };
};

type FlagsOfEntry = { eyes: boolean; fire: boolean; urgent: boolean };

/** .what = every entry the shield read lists, read the way the sweep reads them */
const getAllFlags = (input: {
  sh: ReturnType<typeof genCaller>;
}): { slug: string; flags: FlagsOfEntry }[] => {
  const got = input.sh(
    `eco.priority get --flags eyes,fire,urgent --output json`,
  );
  if (got.status !== 0)
    throw new MalfunctionError('get --flags failed', { stderr: got.stderr });
  return JSON.parse(got.stdout).priorities;
};

/** .what = the flags of one entry, read the way the sweep reads them */
const getFlagsOf = (input: {
  sh: ReturnType<typeof genCaller>;
  slug: string;
}): FlagsOfEntry | null => {
  const entry = getAllFlags({ sh: input.sh }).find(
    (p) => p.slug === input.slug,
  );
  return entry ? entry.flags : null;
};

describe('ecowork.shields', () => {
  given('[case1] an entry that names its crew tree', () => {
    const sh = genCaller({ slug: 'eco-shields-eyes' });
    const slug = 'bigrock://coachbook';

    beforeAll(() => {
      const set = sh(
        `eco.priority set --slug '${slug}' --sev p2 --urg 1w --what 'coach reservations' --ref-tree coachbook`,
      );
      if (set.status !== 0)
        throw new MalfunctionError('seed failed', { stderr: set.stderr });
    });

    when('[t0] a human sets eyes on', () => {
      then('it exits 0 and the entry renders 👀', () => {
        const set = sh(`eco.priority set --slug '${slug}' --eyes on`);
        expect(set.status).toEqual(0);
        expect(set.stdout).toContain('👀');
        // the db sits in a private temp dir; mask its path so the snapshot is stable
        expect(
          set.stdout.replace(
            /into: \S+\/priority\.db/g,
            'into: <tmp>/priority.db',
          ),
        ).toMatchSnapshot();
      });
      then('the shield read lists it with eyes', () => {
        expect(getFlagsOf({ sh, slug })).toMatchObject({
          eyes: true,
          fire: false,
          urgent: false,
        });
      });
    });

    when('[t1] a human sets eyes on again', () => {
      then('it changes naught — the episode is not stacked', () => {
        const set = sh(
          `eco.priority set --slug '${slug}' --eyes on --output json`,
        );
        expect(set.status).toEqual(0);
        expect(JSON.parse(set.stdout).shields.eyesChanged).toEqual(false);
      });
    });

    when('[t2] a human lifts eyes', () => {
      then('the entry leaves the shield read', () => {
        const set = sh(`eco.priority set --slug '${slug}' --eyes off`);
        expect(set.status).toEqual(0);
        expect(set.stdout).not.toContain('👀');
        expect(getFlagsOf({ sh, slug })).toBeNull();
      });
      then('a second lift changes naught', () => {
        const set = sh(
          `eco.priority set --slug '${slug}' --eyes off --output json`,
        );
        expect(set.status).toEqual(0);
        expect(JSON.parse(set.stdout).shields.eyesChanged).toEqual(false);
      });
    });

    when('[t3] a caller with no terminal sets eyes', () => {
      then('it is refused with exit 2, and the fix names a human', () => {
        const set = sh(`eco.priority set --slug '${slug}' --eyes on`, {
          asHuman: false,
        });
        expect(set.status).toEqual(2);
        expect(set.stderr).toContain('ConstraintError');
        expect(set.stderr).toContain('human');
        expect(set.stderr).toMatchSnapshot();
        expect(getFlagsOf({ sh, slug })).toBeNull();
      });
    });

    when('[t4] eyes takes a value other than on or off', () => {
      then('it is refused with exit 2', () => {
        const set = sh(`eco.priority set --slug '${slug}' --eyes yes`);
        expect(set.status).toEqual(2);
        expect(set.stderr).toContain('on or off');
        expect(set.stderr).toMatchSnapshot();
      });
    });
  });

  given('[case2] an entry that names no tree', () => {
    const sh = genCaller({ slug: 'eco-shields-treeless' });
    const slug = 'bigrock://treeless';

    beforeAll(() => {
      const set = sh(
        `eco.priority set --slug '${slug}' --sev p2 --urg 1w --what 'no tree yet'`,
      );
      if (set.status !== 0)
        throw new MalfunctionError('seed failed', { stderr: set.stderr });
    });

    when('[t0] a human sets eyes on', () => {
      then('it is refused: eyes would shield no crew', () => {
        const set = sh(`eco.priority set --slug '${slug}' --eyes on`);
        expect(set.status).toEqual(2);
        expect(set.stderr).toContain('--ref-tree');
        expect(set.stderr).toMatchSnapshot();
      });
    });

    when('[t1] the tree and the eyes arrive in one call', () => {
      then('it lands, and the shield read lists it', () => {
        const set = sh(
          `eco.priority set --slug '${slug}' --ref-tree treeless --eyes on`,
        );
        expect(set.status).toEqual(0);
        expect(getFlagsOf({ sh, slug })?.eyes).toEqual(true);
      });
    });
  });

  given('[case3] a fire route binds an entry', () => {
    const sh = genCaller({ slug: 'eco-shields-fire' });
    const slug = 'bigrock://forecast';

    beforeAll(() => {
      const set = sh(
        `eco.priority set --slug '${slug}' --sev p0 --urg 1d --what 'forecast down' --ref-tree forecast`,
      );
      if (set.status !== 0)
        throw new MalfunctionError('seed failed', { stderr: set.stderr });
    });

    when('[t0] the route binds itself', () => {
      const bound = useThen('the route binds', async () => ({
        set: sh(
          `eco.priority set --slug '${slug}' --fire-route .fire/v2026_12_06.forecast-down`,
        ),
        flags: getFlagsOf({ sh, slug }),
      }));
      then('the entry renders 🔥 and reads fire', () => {
        expect(bound.set.status).toEqual(0);
        expect(bound.set.stdout).toContain('🔥');
        expect(
          bound.set.stdout.replace(
            /into: \S+\/priority\.db/g,
            'into: <tmp>/priority.db',
          ),
        ).toMatchSnapshot();
        expect(bound.flags?.fire).toEqual(true);
      });
      then('a 1d entry is not urgent: fire is never derived from urg', () => {
        expect(bound.flags?.urgent).toEqual(false);
      });
    });

    when('[t1] the route closes its bind', () => {
      then('the entry leaves the shield read', () => {
        const set = sh(`eco.priority set --slug '${slug}' --fire-route none`);
        expect(set.status).toEqual(0);
        expect(set.stdout).not.toContain('🔥');
        expect(getFlagsOf({ sh, slug })).toBeNull();
      });
    });
  });

  given('[case4] a database with an urgent entry and a starred entry', () => {
    const sh = genCaller({ slug: 'eco-shields-urgent' });

    beforeAll(() => {
      const urgent = sh(
        `eco.priority set --slug 'bigrock://tide-feed' --sev p1 --urg 1h --status inflight --what 'tide feed stale'`,
      );
      if (urgent.status !== 0)
        throw new MalfunctionError('seed failed', { stderr: urgent.stderr });
      const starred = sh(
        `eco.priority set --slug 'bigrock://board-rentals' --sev p2 --urg 1w --what 'rentals' --sponsor --sponsor-who bert --sponsor-why 'season'`,
      );
      if (starred.status !== 0)
        throw new MalfunctionError('seed failed', { stderr: starred.stderr });
    });

    when('[t0] the sweep reads --flags eyes,fire,urgent', () => {
      const read = useThen('the sweep reads the flags', async () => ({
        listed: getAllFlags({ sh }),
      }));
      then('the urgent entry is listed with urgent', () => {
        expect(
          read.listed.find((p) => p.slug === 'bigrock://tide-feed')?.flags
            .urgent,
        ).toEqual(true);
      });
      then('the starred entry is absent: a star alone is no shield', () => {
        expect(
          read.listed.find((p) => p.slug === 'bigrock://board-rentals'),
        ).toBeUndefined();
      });
    });

    when('[t1] a get names a flag that is no shield', () => {
      then('it is refused with exit 2 and names the valid set', () => {
        const got = sh(`eco.priority get --flags star --output json`);
        expect(got.status).toEqual(2);
        expect(got.stderr).toContain('eyes, fire, urgent');
        expect(got.stderr).toMatchSnapshot();
      });
    });

    when('[t2] the sweep reads the flags as json', () => {
      then('the json is the exact shape the sweep parses', () => {
        const got = sh(
          `eco.priority get --flags eyes,fire,urgent --output json`,
        );
        expect(got.status).toEqual(0);
        // a stamp field changes per run, so it is masked and no clock value is committed
        expect(
          JSON.parse(
            got.stdout.replace(/("\w+At"\s*:\s*)"[^"]*"/g, '$1"<at>"'),
          ),
        ).toMatchSnapshot();
      });
    });
  });
});
