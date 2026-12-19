import { given, then, when } from 'test-fns';

import { asPhoneTextSaidHeader } from './asPhoneTextSaidHeader';

const FOREMAN =
  'phone://grove=grove-sandpine-v20260901/tree=svc-lessons.beav.feat-book-a-lesson/clone=foreman';
const UUID_TEXT = '07a6b127-3c1d-4e2f-9a8b-5d6e7f809a1b';
const UUID_PRIOR = '9d41e7c0-2b3a-4c5d-8e6f-7a8b9c0d1e2f';
const UUID_GROUP = 'c0ffee12-3456-4789-8abc-def012345678';

const TEST_CASES: {
  description: string;
  given: { re: string | null; group: string | null };
  expect: string;
}[] = [
  {
    description: '[case1] a text to one peer',
    given: { re: null, group: null },
    expect: `🦫🔔 text 07a6b127 from ${FOREMAN}`,
  },
  {
    description: '[case2] a reply to a text',
    given: { re: UUID_PRIOR, group: null },
    expect: `🦫🔔 text 07a6b127 from ${FOREMAN} (re 9d41e7c0)`,
  },
  {
    description: '[case3] a text to a group',
    given: { re: null, group: UUID_GROUP },
    expect: `🦫🔔 text 07a6b127 from ${FOREMAN} to group:c0ffee12`,
  },
  {
    description: '[case4] a reply to a group text',
    given: { re: UUID_PRIOR, group: UUID_GROUP },
    expect: `🦫🔔 text 07a6b127 from ${FOREMAN} to group:c0ffee12 (re 9d41e7c0)`,
  },
];

describe('asPhoneTextSaidHeader', () => {
  TEST_CASES.forEach((thisCase) =>
    given(thisCase.description, () => {
      when('[t0] the header is rendered', () => {
        const header = asPhoneTextSaidHeader({
          record: { uuid: UUID_TEXT, from: FOREMAN, ...thisCase.given },
        });

        then('it is the exact line the story read looks for', () => {
          expect(header).toEqual(thisCase.expect);
        });

        then('it is one line', () => {
          expect(header).not.toContain('\n');
        });

        then('it matches the snapshot', () => {
          expect(header).toMatchSnapshot();
        });
      });
    }),
  );
});
