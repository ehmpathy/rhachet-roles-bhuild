import { ConstraintError } from 'helpful-errors';

import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

export const BHRAIN_PACKAGE = 'rhachet-roles-bhrain';
export const BHRAIN_VERSION_MIN = '0.46.0';

export interface BhrainCascade {
  name: string;
  kind: 'CL' | 'CR';
  path: string;
  repo: string | null;
  task: string | null;
  status: unknown;
  text: string;
}

export interface BhrainReaders {
  getAllCascades: (input: { route: string }) => Promise<BhrainCascade[]>;
  getAllDisputesUnsure: (input: {
    route: string;
  }) => Promise<{ name: string; confidence: string; disputes: string }[]>;
  asDocWithHead: (input: { text: string }) => {
    head: Record<string, string | null | undefined>;
    body: string;
  };
}

/**
 * .what = the dist file of each reader, from the bhrain package root
 * .why = bhrain exports none of them, so each is reached by its dist path
 */
const READER_PATHS: Record<keyof BhrainReaders, string> = {
  getAllCascades: 'dist/domain.operations/route/cascades/getAllCascades.js',
  getAllDisputesUnsure:
    'dist/domain.operations/route/fulcrums/getAllDisputesUnsure.js',
  asDocWithHead: 'dist/domain.operations/route/asDocWithHead.js',
};

/**
 * .what = the root of the bhrain package the repo of the route installed
 * .why = the repo of the route owns the bhrain its routes were written against,
 *        so it is found from that repo, never from the dir of this package
 */
const getBhrainRoot = (input: { repo: string }): string | null => {
  const dirs = input.repo.split('/');
  while (dirs.length > 1) {
    const root = join(dirs.join('/') || '/', 'node_modules', BHRAIN_PACKAGE);
    if (existsSync(join(root, 'package.json'))) return root;
    dirs.pop();
  }
  return null;
};

/**
 * .what = loads the route readers from the bhrain of the repo of the route
 * .why = a judge that cannot read must refuse and name the upgrade, never pass blind
 */
export const getBhrainReaders = (input: { repo: string }): BhrainReaders => {
  const upgrade = `rhx set.package.upgrade --package ${BHRAIN_PACKAGE} --to ${BHRAIN_VERSION_MIN}`;

  const root = getBhrainRoot({ repo: input.repo });
  if (!root)
    throw new ConstraintError(
      `${BHRAIN_PACKAGE} is not installed in the repo of the route`,
      { repo: input.repo, upgrade },
    );

  const version = (
    JSON.parse(readFileSync(join(root, 'package.json'), 'utf-8')) as {
      version: string;
    }
  ).version;
  const require = createRequire(join(root, 'package.json'));

  // the casts below sit at the one external boundary: bhrain ships no types for
  // these dist files, and each export is checked to be a function before use.
  // removal: a typed export of the readers from bhrain retires them.
  const readers = {} as Record<string, unknown>;
  const absent: string[] = [];
  for (const [name, path] of Object.entries(READER_PATHS)) {
    const file = join(root, path);
    if (!existsSync(file)) {
      absent.push(name);
      continue;
    }
    const loaded = require(file) as Record<string, unknown>;
    if (typeof loaded[name] !== 'function') {
      absent.push(name);
      continue;
    }
    readers[name] = loaded[name];
  }

  if (absent.length)
    throw new ConstraintError(
      `${BHRAIN_PACKAGE}@${version} lacks the reader: ${absent.join(', ')}`,
      { repo: input.repo, installed: version, upgrade },
    );

  return readers as unknown as BhrainReaders;
};
