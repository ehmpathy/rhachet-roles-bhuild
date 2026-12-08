import { asPhoneAddressCloneLabel } from './asPhoneAddressCloneLabel';

const TEST_CASES = [
  {
    description: 'a full address gives its clone slug',
    given: {
      address:
        'phone://grove=bert-laptop/tree=svc-lessons.beav.feat-book-a-lesson/clone=director',
    },
    expect: { label: 'director' },
  },
  {
    description: 'a full address keyed by a serial gives the serial',
    given: {
      address:
        'phone://grove=bert-laptop/tree=notebook/clone=4c1e8b27-6a0f-4e15-a6c3-71f20e4d9c05',
    },
    expect: { label: '4c1e8b27-6a0f-4e15-a6c3-71f20e4d9c05' },
  },
  {
    description: 'a string with no clone segment gives itself whole',
    given: { address: 'group:0c5e8f1a' },
    expect: { label: 'group:0c5e8f1a' },
  },
  {
    description: 'a clone segment that is not last is not read as the label',
    given: { address: 'phone://clone=director/tree=notebook' },
    expect: { label: 'phone://clone=director/tree=notebook' },
  },
];

describe('asPhoneAddressCloneLabel', () => {
  TEST_CASES.forEach((thisCase) =>
    test(thisCase.description, () => {
      expect(
        asPhoneAddressCloneLabel({ address: thisCase.given.address }),
      ).toEqual(thisCase.expect.label);
    }),
  );
});
