import { promises as fs } from 'fs';
import { ConstraintError, MalfunctionError } from 'helpful-errors';
import { join } from 'path';
import { genTempDir, getError, given, then, useThen, when } from 'test-fns';

import { genSdkPhoneGrove } from './sdkPhoneGrove';

/**
 * .what = a forest dir with one grove registered under a given ssh alias
 */
const genForestDir = async (input: {
  slug: string;
  grove: string;
  sshAlias: string;
}): Promise<string> => {
  const forestDir = genTempDir({ slug: input.slug });
  await fs.mkdir(join(forestDir, 'groves'), { recursive: true });
  await fs.writeFile(
    join(forestDir, 'groves', `${input.grove}.json`),
    JSON.stringify({ name: input.grove, sshAlias: input.sshAlias }),
  );
  return forestDir;
};

const PAYLOAD = { what: 'wax the longboards before the lesson' };

/**
 * .what = drives the real ssh bin this sdk shells to, against a host no dns lookup can find
 * .why = the phone reads a failed grove hop from ssh's exit and stderr; a drift in how a
 *        failure surfaces would turn an unreachable grove into a silent loss, so the failure
 *        contract is checked against ssh itself, never a fake
 * .note = the `.invalid` tld is reserved (rfc 2606), so the lookup fails on every machine.
 *         a live answer needs a reachable peer grove and its key, which no suite has; the
 *         acceptance journey [case14] walks the full put through a stand-in ssh instead
 */
describe('sdkPhoneGrove', () => {
  given('[case1] a grove registered under a host no lookup can find', () => {
    when('[t0] a put is called through the real ssh', () => {
      const result = useThen('it fails loud', async () => {
        const forestDir = await genForestDir({
          slug: 'sdk-phone-grove-case1',
          grove: 'grove-sandpine-absent',
          sshAlias: 'grove-sandpine-absent.invalid',
        });
        const sdk = genSdkPhoneGrove({ sshBin: null, forestDir });
        const error = await getError(
          sdk.call({
            grove: 'grove-sandpine-absent',
            tree: 'svc-lessons.beav.feat-book-a-lesson',
            verb: 'put',
            payload: PAYLOAD,
          }),
        );
        return { error };
      });

      then('it is a malfunction that names no answer came back', () => {
        expect(result.error).toBeInstanceOf(MalfunctionError);
        expect(result.error.message).toContain(
          'the grove connection gave no answer',
        );
      });

      then('it names the grove, and that ssh ran', () => {
        expect(result.error.message).toContain('grove-sandpine-absent');
        expect(result.error.message).toContain('"spawned": true');
      });
    });
  });

  given('[case2] a grove absent from the registry', () => {
    when('[t0] a put is called', () => {
      const result = useThen('it refuses before any ssh', async () => {
        const forestDir = await genForestDir({
          slug: 'sdk-phone-grove-case2',
          grove: 'grove-sandpine-other',
          sshAlias: 'grove-sandpine-other.invalid',
        });
        const sdk = genSdkPhoneGrove({ sshBin: null, forestDir });
        const error = await getError(
          sdk.call({
            grove: 'grove-sandpine-unknown',
            tree: 'svc-lessons',
            verb: 'put',
            payload: PAYLOAD,
          }),
        );
        return { error };
      });

      then(
        'it is a constraint, and names where to see the known groves',
        () => {
          expect(result.error).toBeInstanceOf(ConstraintError);
          expect(result.error.message).toContain(
            'grove grove-sandpine-unknown is not registered',
          );
          expect(result.error.message).toContain('rhx git.grove.list');
        },
      );
    });
  });

  given('[case3] an ssh bin that does not exist', () => {
    when('[t0] a put is called', () => {
      const result = useThen('it fails as a spawn fault', async () => {
        const forestDir = await genForestDir({
          slug: 'sdk-phone-grove-case3',
          grove: 'grove-sandpine-absent',
          sshAlias: 'grove-sandpine-absent.invalid',
        });
        const sdk = genSdkPhoneGrove({
          sshBin: join(forestDir, 'no-such-ssh'),
          forestDir,
        });
        const error = await getError(
          sdk.call({
            grove: 'grove-sandpine-absent',
            tree: 'svc-lessons',
            verb: 'put',
            payload: PAYLOAD,
          }),
        );
        return { error };
      });

      then('it is a malfunction that says naught reached the grove', () => {
        expect(result.error).toBeInstanceOf(MalfunctionError);
        expect(result.error.message).toContain(
          'could not run ssh to the grove',
        );
        expect(result.error.message).toContain('"spawned": false');
      });
    });
  });

  given('[case4] a tree name that could break the remote command', () => {
    when('[t0] a put is called', () => {
      const result = useThen('it refuses before any ssh', async () => {
        const forestDir = await genForestDir({
          slug: 'sdk-phone-grove-case4',
          grove: 'grove-sandpine-absent',
          sshAlias: 'grove-sandpine-absent.invalid',
        });
        const sdk = genSdkPhoneGrove({ sshBin: null, forestDir });
        const error = await getError(
          sdk.call({
            grove: 'grove-sandpine-absent',
            tree: 'svc-lessons; rm -rf ~',
            verb: 'put',
            payload: PAYLOAD,
          }),
        );
        return { error };
      });

      then('it is a constraint that names the tree', () => {
        expect(result.error).toBeInstanceOf(ConstraintError);
        expect(result.error.message).toContain('tree name is not a plain name');
      });
    });
  });
});
