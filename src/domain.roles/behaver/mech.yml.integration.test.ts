import fs from 'fs';
import path from 'path';
import { given, then, when } from 'test-fns';

import { ROLE_BEHAVER } from './getBehaverRole';

/**
 * .what = clamps the behaver mech.yml: its one hook line, its bounds, and that the build ships it
 * .why  = red when the line is loosened, its run path drifts from the hook the role declares, or the
 *         dist rsync stops to ship it (then rhachet#858's quarantine would read no budget at all)
 *
 * .note = rhachet 1.54 ships no mech.yml parser (it lands with ehmpathy/rhachet#858), so this suite
 *         reads the lines itself; the format is a flat two-space yaml this role owns
 */

const ROLE_DIR = __dirname;
const REPO_ROOT = path.join(__dirname, '../../..');
const MECH = path.join(ROLE_DIR, 'mech.yml');
const MECH_DIST = path.join(REPO_ROOT, 'dist/domain.roles/behaver/mech.yml');

// the value of `key:` on a line of the file, comments cut
const getOneValue = (input: { text: string; key: string }): string | null => {
  const match = new RegExp(
    `^\\s*${input.key.replace('.', '\\.')}:\\s*(.+)$`,
    'm',
  ).exec(input.text);
  return match ? match[1]!.replace(/\s+#.*$/, '').trim() : null;
};

describe('behaver mech.yml', () => {
  given('[case1] the role dir', () => {
    when('[t0] its files are listed', () => {
      then('it ships a mech.yml and no hooks.yml or tool.yml beside it', () => {
        expect(fs.existsSync(MECH)).toBe(true);
        expect(fs.existsSync(path.join(ROLE_DIR, 'hooks.yml'))).toBe(false);
        expect(fs.existsSync(path.join(ROLE_DIR, 'tool.yml'))).toBe(false);
      });
    });
  });

  given('[case2] the boot-behavior line', () => {
    when('[t0] the line is read', () => {
      const text = fs.readFileSync(MECH, 'utf-8');
      then(
        'it names exactly one hook, behaver.boot-behavior, on the rhachet generic onBoot',
        () => {
          expect(text.match(/^ {2}[a-z.-]+:\s*$/gm)).toEqual([
            '  behaver.boot-behavior:',
          ]);
          expect(getOneValue({ text, key: 'on' })).toEqual('onBoot');
          // the key names a hook list the role declares, so the line and the role agree on the event
          expect(Object.keys(ROLE_BEHAVER.hooks?.onBrain ?? {})).toContain(
            getOneValue({ text, key: 'on' }),
          );
        },
      );
      then('its bounds match the measured price', () => {
        expect({
          cpu: getOneValue({ text, key: 'cpu' }),
          spawns: getOneValue({ text, key: 'spawns' }),
          wall: getOneValue({ text, key: 'wall' }),
          toke: getOneValue({ text, key: 'cost.toke' }),
          status: getOneValue({ text, key: 'status' }),
          maxHooks: getOneValue({ text, key: 'max.hooks' }),
          breach: getOneValue({ text, key: 'breach' }),
        }).toEqual({
          cpu: '680',
          spawns: '1',
          wall: '720',
          toke: '0',
          status: 'built',
          maxHooks: '1',
          breach: '{ runs: 3, window: 1h }',
        });
      });
      then('the line reads as a reviewer sees it in a diff', () => {
        expect(text).toMatchSnapshot();
      });
      then('it is the role own hook, so it names no replaces', () => {
        expect(getOneValue({ text, key: 'replaces' })).toBeNull();
      });
      then('its run line is the onBoot command the role declares', () => {
        const [onBootOnly, ...onBootRest] =
          ROLE_BEHAVER.hooks?.onBrain?.onBoot ?? [];
        expect(onBootRest).toEqual([]);
        expect(onBootOnly?.command).toEqual(getOneValue({ text, key: 'run' }));
      });
    });
  });

  given('[case3] the build', () => {
    when('[t0] its dist is read', () => {
      then('dist ships the same mech.yml', () => {
        expect(fs.existsSync(MECH_DIST)).toBe(true);
        expect(fs.readFileSync(MECH_DIST, 'utf-8')).toEqual(
          fs.readFileSync(MECH, 'utf-8'),
        );
      });
    });
  });
});
