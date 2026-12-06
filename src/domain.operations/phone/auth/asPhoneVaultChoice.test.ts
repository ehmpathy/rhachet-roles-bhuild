import { given, then, when } from 'test-fns';

import { asPhoneVaultChoice } from './asPhoneVaultChoice';

const TEST_CASES = [
  {
    description: 'a vault name picks it',
    answer: 'os.secure',
    vault: 'os.secure',
  },
  {
    description: 'the space around a name is cut',
    answer: '  aws.params\n',
    vault: 'aws.params',
  },
  {
    description: 'a number picks the vault at that place',
    answer: '1',
    vault: 'os.secure',
  },
  {
    description: 'the last number picks the last vault',
    answer: '4',
    vault: 'aws.params',
  },
  {
    description: 'a number past the list picks none',
    answer: '5',
    vault: null,
  },
  { description: 'zero picks none', answer: '0', vault: null },
  { description: 'an empty answer picks none', answer: '', vault: null },
  {
    description: 'an unknown name picks none',
    answer: 'os.vault',
    vault: null,
  },
] as const;

describe('asPhoneVaultChoice', () => {
  given('[case1] each answer to the vault prompt', () => {
    TEST_CASES.forEach((thisCase, index) =>
      when(`[t${index}] ${thisCase.description}`, () => {
        then('the vault choice matches', () => {
          expect(asPhoneVaultChoice({ answer: thisCase.answer })).toEqual(
            thisCase.vault,
          );
        });
      }),
    );
  });
});
