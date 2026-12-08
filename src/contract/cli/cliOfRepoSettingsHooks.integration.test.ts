import { readFileSync } from 'fs';
import { join } from 'path';
import { given, then, useThen, when } from 'test-fns';

import { cli } from './index';

/**
 * .what = the committed dir this tree boots its clones from
 * .why = its hook commands call this package's cli by name; a rename or a removal that is not
 *        carried into these files makes every hook that names it throw at each event, in silence
 *        to the author and loud to every clone
 */
const DIR_CLAUDE = join(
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

/**
 * .what = every command string in the settings file's hooks, of every event
 */
const getAllHookCommandsOfSettings = (input: {
  settings: unknown;
}): string[] => {
  const hooks =
    (input.settings as { hooks?: Record<string, unknown> }).hooks ?? {};
  return Object.values(hooks).flatMap((matchers) =>
    (Array.isArray(matchers) ? matchers : []).flatMap(
      (matcher: { hooks?: { command?: string }[] }) =>
        (matcher.hooks ?? []).flatMap((hook) =>
          hook.command ? [hook.command] : [],
        ),
    ),
  );
};

/**
 * .what = every command string in the hooks dispatch manifest
 * .why = rhachet's dispatcher runs each role hook from this manifest; the settings file only
 *        names the dispatcher, so the role commands live here
 * .note = one entry per line, fields split by the unit separator, the command in the ninth;
 *         a `#` line is a human gloss of the entry below it
 */
const getAllHookCommandsOfManifest = (input: { text: string }): string[] =>
  input.text
    .split('\n')
    .filter((line) => line.length > 0 && !line.startsWith('#'))
    .flatMap((line) => {
      const command = line.split('\x1f')[8];
      return command ? [command] : [];
    });

describe('cliOfRepoSettingsHooks', () => {
  given('[case1] the committed repo settings and hooks manifest', () => {
    when('[t0] each hook that calls this package cli is read', () => {
      const result = useThen('each call is found', () => {
        // .note = both files are written by rhachet init; their shapes are read loosely
        const settings: unknown = JSON.parse(
          readFileSync(join(DIR_CLAUDE, 'settings.of.repo.json'), 'utf8'),
        );
        const manifest = readFileSync(
          join(DIR_CLAUDE, 'hooks.dispatch.manifest'),
          'utf8',
        );
        const commands = [
          ...getAllHookCommandsOfSettings({ settings }),
          ...getAllHookCommandsOfManifest({ text: manifest }),
        ];
        const calls = commands.flatMap((command) =>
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
        'the hooks name at least one such call, so the check reads a real file',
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
