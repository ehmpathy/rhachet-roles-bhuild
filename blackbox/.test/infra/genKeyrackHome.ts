import { spawnSync } from 'child_process';
import * as fs from 'fs';
import { MalfunctionError } from 'helpful-errors';
import * as os from 'os';
import * as path from 'path';
import { genTempDir } from 'test-fns';

/**
 * .what = a temp HOME with a real keyrack in it: an ssh key, and the ehmpath host manifest
 * .why = the phone reads its slack keys through the real keyrack sdk, so a journey runs against a
 *        real keyrack that has only the fake keys the journey sets, never the human's own
 *
 * .note = the env carries HOME and XDG_RUNTIME_DIR, so the keyrack and its daemon live under temp
 *         dirs; `prune` stops that daemon and removes its runtime dir
 */
export const genKeyrackHome = (input: {
  slug: string;
  repoDir: string;
}): { env: Record<string, string>; prune: () => void } => {
  const home = genTempDir({ slug: input.slug });

  // the keyrack daemon's unix socket lives in XDG_RUNTIME_DIR, and a socket path must fit in ~108
  // bytes; a dir under the temp HOME runs past that, so the runtime dir sits short, in the os tmp
  const runtimeDir = fs.mkdtempSync(path.join(os.tmpdir(), 'krk-'));
  fs.chmodSync(runtimeDir, 0o700);
  const env = { HOME: home, XDG_RUNTIME_DIR: runtimeDir };
  fs.mkdirSync(path.join(home, '.ssh'), { recursive: true });
  const bin = path.join(process.cwd(), 'node_modules', '.bin', 'rhachet');
  const run = (ran: { cmd: string; args: string[] }) => {
    const spawned = spawnSync(ran.cmd, ran.args, {
      cwd: input.repoDir,
      env: { ...process.env, ...env },
      timeout: 60000,
    });
    if (spawned.status !== 0)
      throw new MalfunctionError('genKeyrackHome: a setup step failed', {
        step: `${ran.cmd} ${ran.args.slice(0, 2).join(' ')}`,
        status: spawned.status,
        stderr: String(spawned.stderr),
        hint: 'the test keyrack could not be built; check that ssh-keygen is on PATH and that rhachet is installed (npm ci)',
      });
  };
  const prikey = path.join(home, '.ssh', 'id_ed25519');
  run({
    cmd: 'ssh-keygen',
    args: ['-t', 'ed25519', '-N', '', '-q', '-f', prikey],
  });
  run({
    cmd: bin,
    args: ['keyrack', 'init', '--owner', 'ehmpath', '--prikey', prikey],
  });
  return {
    env,
    prune: () => {
      spawnSync(bin, ['keyrack', 'daemon', 'prune'], {
        cwd: input.repoDir,
        env: { ...process.env, ...env },
        timeout: 30000,
      });
      fs.rmSync(runtimeDir, { recursive: true, force: true });
    },
  };
};
