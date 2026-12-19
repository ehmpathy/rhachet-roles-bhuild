import { given, then, when } from 'test-fns';

import { asPhoneWakeUuid } from './asPhoneWakeUuid';

const BASE = {
  tree: 'svc-lessons',
  seat: 'director',
  post: { slug: 'swell-alert', saidAt: 'said-at-1' },
};

describe('asPhoneWakeUuid', () => {
  given('[case1] one post, one seat, one tree', () => {
    when('[t0] the uuid is cast', () => {
      then('it yields one uuid on every call', () => {
        expect(asPhoneWakeUuid(BASE)).toEqual(asPhoneWakeUuid(BASE));
      });

      then('it is shaped as a version-5 uuid', () => {
        expect(asPhoneWakeUuid(BASE)).toMatch(
          /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-8[0-9a-f]{3}-[0-9a-f]{12}$/,
        );
      });
    });
  });

  given('[case2] a wake that differs in one coordinate', () => {
    when('[t0] the uuid is cast', () => {
      test.each([
        { description: 'another tree', given: { ...BASE, tree: 'svc-boards' } },
        { description: 'another seat', given: { ...BASE, seat: 'mechanic' } },
        {
          description: 'another post',
          given: {
            ...BASE,
            post: { slug: 'tide-chart', saidAt: 'said-at-1' },
          },
        },
        {
          description: 'a re-post of the same slug',
          given: {
            ...BASE,
            post: { slug: 'swell-alert', saidAt: 'said-at-2' },
          },
        },
      ])('then: $description yields another uuid', (thisCase) => {
        expect(asPhoneWakeUuid(thisCase.given)).not.toEqual(
          asPhoneWakeUuid(BASE),
        );
      });
    });
  });
});
