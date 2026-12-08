import { asIsoTimeStamp } from 'iso-time';

import { asPhoneTreeBundleNewest } from './asPhoneTreeBundleNewest';

const TEST_CASES = [
  {
    description: 'no files is no bundle',
    given: { files: [] },
    expect: { bundle: null },
  },
  {
    description: 'one file is that bundle, by its path in the tree',
    given: {
      files: [{ name: 'run.bc', mtimeMs: Date.parse('2026-11-27T08:00:00Z') }],
    },
    expect: {
      bundle: {
        path: 'node_modules/rhachet/bin/run.bc',
        changedAt: asIsoTimeStamp('2026-11-27T08:00:00Z'),
      },
    },
  },
  {
    description: 'of several files, the one changed last is the bundle',
    given: {
      files: [
        { name: 'old.bc', mtimeMs: Date.parse('2026-11-20T08:00:00Z') },
        { name: 'new.bc', mtimeMs: Date.parse('2026-11-27T08:00:00Z') },
        { name: 'mid.bc', mtimeMs: Date.parse('2026-11-24T08:00:00Z') },
      ],
    },
    expect: {
      bundle: {
        path: 'node_modules/rhachet/bin/new.bc',
        changedAt: asIsoTimeStamp('2026-11-27T08:00:00Z'),
      },
    },
  },
  {
    description:
      'of files changed at one instant, the name first in sort order is the bundle, in any dir order',
    given: {
      files: [
        { name: 'zeta.bc', mtimeMs: Date.parse('2026-11-27T08:00:00Z') },
        { name: 'alpha.bc', mtimeMs: Date.parse('2026-11-27T08:00:00Z') },
      ],
    },
    expect: {
      bundle: {
        path: 'node_modules/rhachet/bin/alpha.bc',
        changedAt: asIsoTimeStamp('2026-11-27T08:00:00Z'),
      },
    },
  },
];

describe('asPhoneTreeBundleNewest', () => {
  TEST_CASES.forEach((thisCase) =>
    test(thisCase.description, () => {
      expect(
        asPhoneTreeBundleNewest({
          files: thisCase.given.files,
          dirRel: 'node_modules/rhachet/bin',
        }),
      ).toEqual(thisCase.expect.bundle);
    }),
  );
});
