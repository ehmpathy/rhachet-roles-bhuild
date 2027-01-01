import { spawnSync } from 'child_process';

/**
 * .what = the start time of a live process, as `ps` reports it; null when no process has the pid
 * .why = a pid alone does not name a process: after a crash or a reboot the kernel hands the same
 *        pid to an unrelated program. the pair (pid, start) does name one, so a lock that records
 *        both can tell its owner from a stranger that reuses the pid
 * .note = `ps -o lstart=` prints the same fixed form on linux and on macos
 */
export const getOneProcessStart = (input: { pid: number }): string | null => {
  const result = spawnSync('ps', ['-o', 'lstart=', '-p', String(input.pid)], {
    encoding: 'utf8',
  });
  if (result.error) throw result.error;
  const start = result.stdout.trim();
  return start === '' ? null : start;
};
