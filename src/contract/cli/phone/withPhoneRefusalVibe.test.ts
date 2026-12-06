import { given, then, when } from 'test-fns';

import { genPhoneMalfunction } from '@src/domain.operations/phone/render/genPhoneMalfunction';
import { genPhoneRefusal } from '@src/domain.operations/phone/render/genPhoneRefusal';

import { withPhoneRefusalVibe } from './withPhoneRefusalVibe';

/**
 * .what = a print sink that keeps each line it is handed, in place of stderr
 */
const genPrintErrorFake = () => {
  const errors: string[] = [];
  return { errors, printError: (line: string) => errors.push(line) };
};

describe('withPhoneRefusalVibe', () => {
  given('[case1] a logic that throws a phone malfunction', () => {
    when('[t0] it runs', () => {
      then(
        'it prints the vibe and the message, no frames, and sets exit 1',
        async () => {
          const sink = genPrintErrorFake();
          const exitBefore = process.exitCode;
          await withPhoneRefusalVibe(async () => {
            throw genPhoneMalfunction({
              vibe: 'bummer, slack is out of reach',
              headline: 'slack unreachable',
              nodes: [{ text: 'safe to rerun' }],
            });
          }, sink)();
          const exitCode = process.exitCode;
          process.exitCode = exitBefore;
          expect(sink.errors[0]).toEqual('🦫 bummer, slack is out of reach\n');
          expect(sink.errors[1]).toContain(
            '💥 MalfunctionError: slack unreachable',
          );
          expect(sink.errors.join('\n')).not.toMatch(/\n\s+at /);
          expect(exitCode).toEqual(1);
        },
      );
    });
  });

  given('[case2] a logic that throws a phone refusal', () => {
    when('[t0] it runs', () => {
      then(
        'it prints the vibe, and rethrows for the shared exit 2',
        async () => {
          const sink = genPrintErrorFake();
          const refusal = genPhoneRefusal({
            vibe: 'bummer',
            headline: 'no',
            nodes: [],
          });
          await expect(
            withPhoneRefusalVibe(async () => {
              throw refusal;
            }, sink)(),
          ).rejects.toBe(refusal);
          expect(sink.errors).toEqual(['🦫 bummer\n']);
        },
      );
    });
  });
});
