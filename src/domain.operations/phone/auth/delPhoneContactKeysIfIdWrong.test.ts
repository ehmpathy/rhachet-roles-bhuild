import { given, then, useThen, when } from 'test-fns';

import { delPhoneContactKeysIfIdWrong } from './delPhoneContactKeysIfIdWrong';

const KEYS = [
  {
    key: 'PHONE_SLACK_MEMBER_ID',
    reach: 'phone://slack=sandpine/member=bert',
    vault: 'os.secure',
  },
];

const genShxFake = () => {
  const calls: string[] = [];
  return {
    calls,
    shx: async (command: string) => {
      calls.push(command);
      return { stdout: '', stderr: '' };
    },
  };
};

describe('delPhoneContactKeysIfIdWrong', () => {
  given('[case1] a post the far end refused for a wrong id', () => {
    when('[t0] the keys are cleared', () => {
      const result = useThen('each id is deleted', async () => {
        const fake = genShxFake();
        await delPhoneContactKeysIfIdWrong(
          { isIdWrong: true, keys: KEYS },
          { shx: fake.shx },
        );
        return fake;
      });

      then('one keyrack del runs per key, at its reach', () => {
        expect(result.calls).toHaveLength(1);
        expect(result.calls[0]).toContain('keyrack del');
        expect(result.calls[0]).toContain('PHONE_SLACK_MEMBER_ID');
        expect(result.calls[0]).toContain('phone://slack=sandpine/member=bert');
      });
    });
  });

  given('[case2] a post whose id was right', () => {
    when('[t0] the keys are offered', () => {
      const result = useThen('no id is touched', async () => {
        const fake = genShxFake();
        await delPhoneContactKeysIfIdWrong(
          { isIdWrong: false, keys: KEYS },
          { shx: fake.shx },
        );
        return fake;
      });

      then('no keyrack command runs', () => {
        expect(result.calls).toEqual([]);
      });
    });
  });
});
