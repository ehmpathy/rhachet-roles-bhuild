import { given, then, when } from 'test-fns';

import { isPhoneAddressOnGroveOf } from './isPhoneAddressOnGroveOf';

const SELF = 'phone://grove=bert-laptop/tree=notebook/clone=director';

const TEST_CASES = [
  {
    description: 'a seat in the same tree is on the grove',
    address: 'phone://grove=bert-laptop/tree=notebook/clone=mechanic',
    expect: true,
  },
  {
    description: 'a seat in another tree of the same grove is on the grove',
    address:
      'phone://grove=bert-laptop/tree=svc-lessons.beav.feat-book-a-lesson/clone=mechanic',
    expect: true,
  },
  {
    description: 'a seat on another grove is not',
    address: 'phone://grove=tidepool/tree=notebook/clone=director',
    expect: false,
  },
  {
    description: 'a grove whose name extends this one is not',
    address: 'phone://grove=bert-laptop-2/tree=notebook/clone=director',
    expect: false,
  },
  {
    description: 'an address into an outside app is on no grove',
    address: 'phone://slack=sandpine/member=bert',
    expect: false,
  },
];

describe('isPhoneAddressOnGroveOf', () => {
  given('[case1] an address and this seat', () => {
    when('[t0] the address is checked against the grove', () => {
      TEST_CASES.forEach((thisCase) =>
        then(thisCase.description, () => {
          expect(
            isPhoneAddressOnGroveOf({ address: thisCase.address, of: SELF }),
          ).toEqual(thisCase.expect);
        }),
      );
    });
  });
});
