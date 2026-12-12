import { MalfunctionError } from 'helpful-errors';
import os from 'os';
import path from 'path';
import { genTempDir, getError, given, then, useThen, when } from 'test-fns';

import { asCliMalfunctionOutput } from '@src/infra/cli/asCliMalfunctionOutput';

import { assertRadioGateReleaseCall } from './assertRadioGateReleaseCall';

// a render trails stack frames and names temp paths; drop the frames and mask the paths so a snapshot is stable
const asMaskedRender = (input: { render: string }): string =>
  input.render
    .split('\n')
    .filter((line) => !/^\s+at /.test(line))
    .join('\n')
    .replace(
      new RegExp(
        os.tmpdir().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + "[^\\s)']*",
        'g',
      ),
      '<tmp>',
    );

describe('assertRadioGateReleaseCall', () => {
  given('[case2] a cwd that is inside no git worktree', () => {
    const cwd = genTempDir({ slug: 'gate-assert-c2' });

    when('[t0] the call finds no worktree root', () => {
      const result = useThen('it throws', async () => ({
        error: await getError(async () =>
          assertRadioGateReleaseCall({
            flags: {},
            positionals: [],
            cwd,
            treeDir: null,
          }),
        ),
      }));

      then(
        'a malfunction that says no worktree is here, and where to run',
        () => {
          expect(result.error).toBeInstanceOf(MalfunctionError);
          expect(result.error.message).toContain(
            'must run at the worktree root',
          );
          expect(result.error.message).toContain('(no git worktree here)');
          expect(result.error.message).toContain(
            'run the release from inside a git worktree, at its root',
          );
          expect(
            asMaskedRender({
              render: asCliMalfunctionOutput({
                error: result.error as MalfunctionError,
              })
                .split(cwd)
                .join('<cwd>'),
            }),
          ).toMatchSnapshot();
        },
      );
    });
  });

  given('[case1] a worktree root that is gone', () => {
    const cwd = genTempDir({ slug: 'gate-assert-c1' });
    const treeDir = path.join(cwd, 'removed-worktree');

    when('[t0] the call names a root that cannot be read', () => {
      const result = useThen('it throws', async () => ({
        error: await getError(async () =>
          assertRadioGateReleaseCall({
            flags: {},
            positionals: [],
            cwd,
            treeDir,
          }),
        ),
      }));

      then('a malfunction that names both paths, never a raw fs error', () => {
        expect(result.error).toBeInstanceOf(MalfunctionError);
        expect(result.error.message).toContain(
          'could not read the worktree root',
        );
        expect(result.error.message).toContain(cwd);
        expect(result.error.message).toContain(treeDir);
        expect(result.error.message).toContain('ENOENT');
        expect(
          asMaskedRender({
            render: asCliMalfunctionOutput({
              error: result.error as MalfunctionError,
            })
              .split(treeDir)
              .join('<root>')
              .split(cwd)
              .join('<cwd>'),
          }),
        ).toMatchSnapshot();
      });
    });
  });
});
