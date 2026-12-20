import { promises as fs } from 'fs';
import { join } from 'path';
import { genTempDir, given, then, useThen, when } from 'test-fns';

import { sdkGroveList } from './sdkGroveList';

const GROVE_ALIASED = 'grove-sandpine-v20260901';
const GROVE_BARE = 'grove-sandpine-v20261119';
const GROVE_BROKEN = 'grove-sandpine-v20261201';

/**
 * .what = a forest of three groves, read by the real supervisor list skill
 * .why = the phone reads the forest only through `git.grove.list` (i013); the skill is real here
 */
const genForest = async (input: {
  slug: string;
}): Promise<{ forestDir: string }> => {
  const forestDir = join(genTempDir({ slug: input.slug }), 'forest');
  await fs.mkdir(join(forestDir, 'groves'), { recursive: true });
  await fs.writeFile(
    join(forestDir, 'groves', `${GROVE_ALIASED}.json`),
    JSON.stringify({ name: GROVE_ALIASED, sshAlias: `alias-${GROVE_ALIASED}` }),
  );
  await fs.writeFile(
    join(forestDir, 'groves', `${GROVE_BARE}.json`),
    JSON.stringify({ name: GROVE_BARE }),
  );
  await fs.writeFile(
    join(forestDir, 'groves', `${GROVE_BROKEN}.json`),
    '{ not json',
  );
  return { forestDir };
};

describe('sdkGroveList.getOne', () => {
  given('[case1] a forest of three groves (i013)', () => {
    const scene = useThen('the forest is laid', () =>
      genForest({ slug: 'sdk-grove-list-get-one-c1' }),
    );

    when('[t0] a grove with an ssh alias is asked for', () => {
      const result = useThen('it reads the forest', () =>
        sdkGroveList.getOne({
          forestDir: scene.forestDir,
          grove: GROVE_ALIASED,
        }),
      );
      then('it names the alias a send dials', () => {
        expect(result).toEqual({
          name: GROVE_ALIASED,
          sshAlias: `alias-${GROVE_ALIASED}`,
          readable: true,
        });
      });
    });

    when('[t1] a grove with no ssh alias is asked for', () => {
      const result = useThen('it reads the forest', () =>
        sdkGroveList.getOne({ forestDir: scene.forestDir, grove: GROVE_BARE }),
      );
      then('it names no alias, so a send dials the grove by name', () => {
        expect(result).toEqual({
          name: GROVE_BARE,
          sshAlias: null,
          readable: true,
        });
      });
    });

    when('[t2] a grove whose record is not json is asked for', () => {
      const result = useThen('it reads the forest', () =>
        sdkGroveList.getOne({
          forestDir: scene.forestDir,
          grove: GROVE_BROKEN,
        }),
      );
      then('it is known, and marked unreadable', () => {
        expect(result).toEqual({
          name: GROVE_BROKEN,
          sshAlias: null,
          readable: false,
        });
      });
    });

    when('[t3] a grove the forest does not name is asked for', () => {
      const result = useThen('it reads the forest', async () => ({
        found: await sdkGroveList.getOne({
          forestDir: scene.forestDir,
          grove: 'pop-os',
        }),
      }));
      then('it answers null', () => {
        expect(result.found).toBeNull();
      });
    });
  });

  given('[case2] a laptop with no forest registry at all', () => {
    when('[t0] any grove is asked for', () => {
      const result = useThen('it reads the forest', async () => ({
        found: await sdkGroveList.getOne({
          forestDir: join(
            genTempDir({ slug: 'sdk-grove-list-get-one-c2' }),
            'forest',
          ),
          grove: GROVE_ALIASED,
        }),
      }));
      then('it answers null, since an absent forest names no grove', () => {
        expect(result.found).toBeNull();
      });
    });
  });
});

describe('sdkGroveList.getAll', () => {
  given('[case1] a forest of three groves, one of them unreadable', () => {
    const scene = useThen('the forest is laid', () =>
      genForest({ slug: 'sdk-grove-list-get-all-c1' }),
    );

    when('[t0] every grove is asked for', () => {
      const result = useThen('it reads the forest', async () => ({
        listed: await sdkGroveList.getAll({ forestDir: scene.forestDir }),
      }));
      then('it names the readable groves, and the unreadable one apart', () => {
        expect([...(result.listed?.groves ?? [])].sort()).toEqual([
          GROVE_ALIASED,
          GROVE_BARE,
        ]);
        expect(result.listed?.unreadable).toEqual([GROVE_BROKEN]);
      });
    });
  });

  given('[case2] a grove box with no forest registry at all', () => {
    when('[t0] every grove is asked for', () => {
      const result = useThen('it reads the forest', async () => ({
        listed: await sdkGroveList.getAll({
          forestDir: join(
            genTempDir({ slug: 'sdk-grove-list-get-all-c2' }),
            'forest',
          ),
        }),
      }));
      then(
        'it answers null apart from an empty forest, and does not refuse',
        () => {
          expect(result.listed).toBeNull();
        },
      );
    });
  });
});
