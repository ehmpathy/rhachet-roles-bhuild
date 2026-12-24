import { readFileSync } from 'fs';
import { join } from 'path';
import { given, then, useThen, when } from 'test-fns';

import { cli } from './index';

/**
 * .what = the committed hook manifest this tree boots its clones with
 * .why = its hook commands call this package's cli by name; a rename or a removal that is not
 *        carried into this file makes every hook that names it throw at each event, in silence
 *        to the author and loud to every clone
 * .note = rhachet init writes every hook command into this manifest, and the repo settings carry
 *         one dispatch command that reads it; so the manifest is the file that names each hook
 */
const PATH_MANIFEST = join(
  __dirname,
  '../../../.agent/.actors/actor.via.repo=ambient/brain/.claude/hooks.dispatch.manifest',
);

/**
 * .what = the package specifiers a hook may import, as package.json `exports` declares them
 */
const SPECIFIERS_EXPORTED = [
  'rhachet-roles-bhuild',
  'rhachet-roles-bhuild/cli',
];

/**
 * .what = every command line in the manifest: a `# <event> · … · <command>` comment per hook
 * .why = the comment carries the command whole, so the check reads one line per hook
 */
const getAllHookCommands = (input: { manifest: string }): string[] =>
  input.manifest
    .split('\n')
    .filter((line) => line.startsWith('# '))
    .flatMap((line) => {
      const command = line.split(' · ').at(-1);
      return command ? [command] : [];
    });

describe('cliOfRepoSettingsHooks', () => {
  given('[case1] the committed hook manifest', () => {
    when('[t0] each hook that calls this package cli is read', () => {
      const result = useThen('each call is found', () => {
        const manifest = readFileSync(PATH_MANIFEST, 'utf8');
        const calls = getAllHookCommands({ manifest }).flatMap((command) =>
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
        'the manifest names at least one such hook, so the check reads a real file',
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
