import { asGroveNameFromFile } from './asGroveNameFromFile';

const TEST_CASES = [
  {
    description: 'a registry record names its grove',
    given: { file: 'pop-os.json' },
    expect: { grove: 'pop-os' },
  },
  {
    description: 'a long grove name keeps its dashes',
    given: { file: 'grove-sandpine-v20260901.json' },
    expect: { grove: 'grove-sandpine-v20260901' },
  },
  {
    description: 'a file that is not a record names no grove',
    given: { file: 'pop-os.json.tmp' },
    expect: { grove: null },
  },
  {
    description: 'a file with no suffix names no grove',
    given: { file: 'pop-os' },
    expect: { grove: null },
  },
];

describe('asGroveNameFromFile', () => {
  for (const thisCase of TEST_CASES) {
    test(thisCase.description, () => {
      const grove = asGroveNameFromFile(thisCase.given);
      expect(grove).toEqual(thisCase.expect.grove);
    });
  }
});
