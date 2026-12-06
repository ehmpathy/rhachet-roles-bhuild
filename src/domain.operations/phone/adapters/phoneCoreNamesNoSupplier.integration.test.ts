import { promises as fs } from 'fs';
import { join, relative } from 'path';
import { given, then, useThen, when } from 'test-fns';

/**
 * .what = the phone core names no supplier: no prod file of the phone outside its adapter dirs
 *         imports a supplier's adapter dir or sdk, or is named for a supplier
 * .why = the adapter contract promises a next supplier adds one adapter dir and one registry
 *        entry, with no core edit; a core file that imports `adapters/slack`, the slack sdk, or
 *        that declares a slack type breaks that promise silently, so it is clamped here
 *
 * .note = the core is every phone dir: the operations, the objects, the daos, and the cli. the one
 *         file allowed to name a supplier is the composition root, which wires the sdk to the
 *         registry; `adapters/genPhoneAdapters` is inside the adapter dir already
 */
const SRC_DIR = join(__dirname, '..', '..', '..');
const CORE_DIRS = [
  'domain.operations/phone',
  'domain.objects/phone',
  'access/daos',
  'contract/cli',
];
const COMPOSITION_ROOT = ['contract/cli/phone/getPhoneContextFromEnv.ts'];
const SUPPLIERS = ['slack'];
const SUPPLIER_SDKS = ['sdkSlack'];

const getAllProdFiles = async (input: { dir: string }): Promise<string[]> => {
  const names = await fs.readdir(input.dir, {
    recursive: true,
    withFileTypes: true,
  });
  return names
    .filter((entry) => entry.isFile() && entry.name.endsWith('.ts'))
    .filter((entry) => !entry.name.includes('.test.'))
    .flatMap((entry) => [join(entry.parentPath, entry.name)]);
};

/**
 * .what = whether a file of the core is one the clamp reads: a phone file, outside the adapter dirs
 *         and the composition root
 */
const isCoreFile = (input: { rel: string }): boolean => {
  if (COMPOSITION_ROOT.includes(input.rel)) return false;
  if (input.rel.startsWith('domain.operations/phone/adapters/')) return false;
  if (input.rel.startsWith('domain.operations/phone/')) return true;
  if (input.rel.startsWith('domain.objects/phone/')) return true;
  return /phone/i.test(input.rel);
};

/**
 * .what = each supplier a text names by an adapter dir or an sdk path
 */
const getAllSuppliersNamed = (input: { text: string }): string[] => [
  ...SUPPLIERS.filter((supplier) =>
    input.text.includes(`adapters/${supplier}/`),
  ).map((supplier) => `adapters/${supplier}`),
  ...SUPPLIER_SDKS.filter((sdk) =>
    input.text.includes(`access/sdks/${sdk}`),
  ).map((sdk) => `access/sdks/${sdk}`),
];

/**
 * .what = each supplier a file path is named for, such as `PhoneSlackAddress.ts`
 */
const getAllSuppliersInName = (input: { rel: string }): string[] =>
  SUPPLIERS.filter((supplier) =>
    new RegExp(supplier, 'i').test(input.rel.split('/').pop() ?? ''),
  ).map((supplier) => `a ${supplier} name`);

describe('phone core names no supplier', () => {
  given('[case1] every prod file of the phone core', () => {
    when('[t0] its imports and its name are read', () => {
      const result = useThen('each supplier it names is found', async () => {
        const files = (
          await Promise.all(
            CORE_DIRS.map((dir) =>
              getAllProdFiles({ dir: join(SRC_DIR, dir) }),
            ),
          )
        )
          .flat()
          .map((file) => relative(SRC_DIR, file))
          .filter((rel) => isCoreFile({ rel }));
        const leaks = await Promise.all(
          files.map(async (rel) => {
            const text = await fs.readFile(join(SRC_DIR, rel), 'utf8');
            return [
              ...getAllSuppliersNamed({ text }),
              ...getAllSuppliersInName({ rel }),
            ].map((supplier) => `${rel} names ${supplier}`);
          }),
        );
        return { files, leaks: leaks.flat() };
      });

      then('the core has prod files to read, in each of its dirs', () => {
        expect(result.files.length).toBeGreaterThan(10);
        expect(
          result.files.some((rel) => rel.startsWith('domain.objects/phone/')),
        ).toBe(true);
        expect(result.files.some((rel) => rel.startsWith('access/daos/'))).toBe(
          true,
        );
        expect(
          result.files.some((rel) => rel.startsWith('contract/cli/')),
        ).toBe(true);
      });

      then(
        'no core file imports a supplier adapter or sdk, or is named for a supplier',
        () => {
          expect(result.leaks).toEqual([]);
        },
      );
    });
  });

  given('[case2] a core file that names a supplier', () => {
    when('[t0] the clamp reads a file that imports a supplier sdk', () => {
      then(
        'it is named a leak, so the clamp goes red on the old context',
        () => {
          const text = [
            "import type { SdkSlack } from '@src/access/sdks/sdkSlack';",
            'export interface PhoneContext { sdkSlack: SdkSlack }',
          ].join('\n');
          expect(getAllSuppliersNamed({ text })).toEqual([
            'access/sdks/sdkSlack',
          ]);
        },
      );
    });

    when('[t1] the clamp reads a file that imports an adapter dir', () => {
      then('it is named a leak', () => {
        const text = "import { x } from './adapters/slack/setPhoneSlackPost';";
        expect(getAllSuppliersNamed({ text })).toEqual(['adapters/slack']);
      });
    });

    when('[t2] the clamp reads a slack type in the core objects dir', () => {
      then('it is a core file, and its name is a leak', () => {
        const rel = 'domain.objects/phone/PhoneSlackAddress.ts';
        expect(isCoreFile({ rel })).toBe(true);
        expect(getAllSuppliersInName({ rel })).toEqual(['a slack name']);
      });
    });

    when('[t3] the clamp reads the composition root', () => {
      then('it is not a core file, since it wires the supplier in', () => {
        expect(isCoreFile({ rel: COMPOSITION_ROOT[0]! })).toBe(false);
      });
    });
  });
});
