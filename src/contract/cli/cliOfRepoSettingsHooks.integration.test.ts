import { join } from 'path';
import { given, then, useThen, when } from 'test-fns';

import { getAllClaudeHooksOfBrainDir } from '../../.test/utils/getAllClaudeHooksOfBrainDir';
import { cli } from './index';

/**
 * .what = the committed brain dir this tree boots its clones with
 * .why = the hooks its settings and dispatch manifest list call this package's cli by name; a
 *        rename or a removal that is not carried into them makes every hook that names it throw at
 *        each event, in silence to the author and loud to every clone
 */
const BRAIN_DIR = join(
  __dirname,
  '../../../.agent/.actors/actor.via.repo=ambient/brain/.claude',
);

/**
 * .what = the package specifiers a hook may import, as package.json `exports` declares them
 */
const SPECIFIERS_EXPORTED = [
  'rhachet-roles-bhuild',
  'rhachet-roles-bhuild/cli',
];

describe('cliOfRepoSettingsHooks', () => {
  given('[case1] the committed repo settings', () => {
    when('[t0] each hook that calls this package cli is read', () => {
      const result = useThen('each call is found', () => {
        const hooks = getAllClaudeHooksOfBrainDir({ brainDir: BRAIN_DIR });
        const calls = hooks.flatMap(({ command }) =>
          [
            ...command.matchAll(
              /import\('([^']+)'\)\.then\(m => m\.cli\.(\w+)\(\)\)/g,
            ),
          ].map((match) => ({
            command,
            specifier: match[1]!,
            name: match[2]!,
          })),
        );
        return { calls };
      });

      then(
        'the settings hold at least one such hook, so the check reads a real file',
        () => {
          expect(result.calls.length).toBeGreaterThan(0);
        },
      );

      then('each hook imports a specifier the package exports', () => {
        expect(
          result.calls.filter(
            (call) => !SPECIFIERS_EXPORTED.includes(call.specifier),
          ),
        ).toEqual([]);
      });

      then('each m.cli.<name> a hook calls exists in the cli export', () => {
        const names: Record<string, unknown> = cli;
        expect(
          result.calls
            .filter((call) => typeof names[call.name] !== 'function')
            .map((call) => call.command),
        ).toEqual([]);
      });
    });
  });
});
