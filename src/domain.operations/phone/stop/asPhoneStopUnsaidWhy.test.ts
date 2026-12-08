import { asIsoTimeStamp } from 'iso-time';
import { given, then, when } from 'test-fns';

import { PhoneAddress } from '@src/domain.objects/phone/PhoneAddress';
import { PhoneSelf } from '@src/domain.objects/phone/PhoneSelf';

import type { PhoneSelfAtStop } from '../self/getOnePhoneSelfAtStop';
import { asPhoneStopUnsaidWhy } from './asPhoneStopUnsaidWhy';

const TREE = '/git/svc-lessons.beav.feat-book-a-lesson';
const SERIAL = '4c1e8b27-6a0f-4e15-a6c3-71f20e4d9c05';

const SELF = new PhoneSelf({
  serial: SERIAL,
  treeDir: TREE,
  address: new PhoneAddress({
    grove: 'bert-laptop',
    tree: 'svc-lessons.beav.feat-book-a-lesson',
    clone: SERIAL,
  }),
});

const BUNDLE = {
  path: 'node_modules/rhachet/bin/run.bun.rhachet-run.bc',
  changedAt: asIsoTimeStamp('2026-11-27T08:00:00Z'),
};

const genSlugless = (input: { spawnedAt: string | null }): PhoneSelfAtStop => ({
  kind: 'slugless',
  self: SELF,
  roster: [],
  spawnedAt: input.spawnedAt ? asIsoTimeStamp(input.spawnedAt) : null,
});

describe('asPhoneStopUnsaidWhy', () => {
  given('[case1] a named seat', () => {
    when('[t0] its why is asked', () => {
      then('it has none', () => {
        expect(
          asPhoneStopUnsaidWhy({
            seat: { kind: 'named', self: SELF, roster: [] },
            bundle: BUNDLE,
          }),
        ).toEqual(null);
      });
    });
  });

  given('[case2] an unnamed seat', () => {
    when('[t0] its why is asked', () => {
      then('it is the seat own why, unchanged', () => {
        const why = { kind: 'absent' as const, serial: SERIAL };
        expect(
          asPhoneStopUnsaidWhy({
            seat: { kind: 'unnamed', why, roster: [] },
            bundle: BUNDLE,
          }),
        ).toEqual(why);
      });
    });
  });

  given('[case3] a slugless seat whose clone spawned before the bundle', () => {
    when('[t0] its why is asked', () => {
      then('it names the stale bundle with both instants', () => {
        expect(
          asPhoneStopUnsaidWhy({
            seat: genSlugless({ spawnedAt: '2026-11-25T08:00:00Z' }),
            bundle: BUNDLE,
          }),
        ).toEqual({
          kind: 'slugless',
          you: `phone://grove=bert-laptop/tree=svc-lessons.beav.feat-book-a-lesson/clone=${SERIAL}`,
          stale: {
            spawnedAt: asIsoTimeStamp('2026-11-25T08:00:00Z'),
            bundle: BUNDLE,
          },
        });
      });
    });
  });

  given('[case4] a slugless seat whose clone spawned after the bundle', () => {
    when('[t0] its why is asked', () => {
      then('it claims no stale bundle', () => {
        expect(
          asPhoneStopUnsaidWhy({
            seat: genSlugless({ spawnedAt: '2026-11-28T08:00:00Z' }),
            bundle: BUNDLE,
          }),
        ).toMatchObject({ kind: 'slugless', stale: null });
      });
    });
  });

  given('[case5] a slugless seat that lacks one of the two instants', () => {
    when('[t0] the clone has no spawn instant', () => {
      then('it claims no stale bundle', () => {
        expect(
          asPhoneStopUnsaidWhy({
            seat: genSlugless({ spawnedAt: null }),
            bundle: BUNDLE,
          }),
        ).toMatchObject({ kind: 'slugless', stale: null });
      });
    });

    when('[t1] the tree has no bundle', () => {
      then('it claims no stale bundle', () => {
        expect(
          asPhoneStopUnsaidWhy({
            seat: genSlugless({ spawnedAt: '2026-11-25T08:00:00Z' }),
            bundle: null,
          }),
        ).toMatchObject({ kind: 'slugless', stale: null });
      });
    });
  });
});
