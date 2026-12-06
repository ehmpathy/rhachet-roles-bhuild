import { given, then, when } from 'test-fns';

import { asPhoneAddressParts } from './asPhoneAddressParts';

const TEST_CASES = [
  {
    description: 'a two-part slack address yields two parts in order',
    given: { raw: 'phone://slack=sandpine/member=bert' },
    expect: {
      output: [
        { key: 'slack', value: 'sandpine' },
        { key: 'member', value: 'bert' },
      ],
    },
  },
  {
    description: 'a three-part grove address yields three parts in order',
    given: { raw: 'phone://grove=bert-laptop/tree=main/clone=one' },
    expect: {
      output: [
        { key: 'grove', value: 'bert-laptop' },
        { key: 'tree', value: 'main' },
        { key: 'clone', value: 'one' },
      ],
    },
  },
  {
    description: 'a part with no equals sign is dropped',
    given: { raw: 'phone://slack=sandpine/bert' },
    expect: { output: [{ key: 'slack', value: 'sandpine' }] },
  },
  {
    description: 'a part with an empty key is dropped',
    given: { raw: 'phone://=x/member=bert' },
    expect: { output: [{ key: 'member', value: 'bert' }] },
  },
  {
    description: 'a value may be empty and keeps its key',
    given: { raw: 'phone://slack=' },
    expect: { output: [{ key: 'slack', value: '' }] },
  },
  {
    description: 'an empty tail yields no parts',
    given: { raw: 'phone://' },
    expect: { output: [] },
  },
];

describe('asPhoneAddressParts', () => {
  given('[case1] each raw address', () => {
    TEST_CASES.forEach((thisCase, index) =>
      when(`[t${index}] ${thisCase.description}`, () => {
        then('the parts match', () => {
          expect(asPhoneAddressParts(thisCase.given)).toEqual(
            thisCase.expect.output,
          );
        });
      }),
    );
  });
});
