import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { genTempDir, given, then, useThen, when } from 'test-fns';

import { asPtyCommand } from './asPtyCommand';

/**
 * .what = runs a command, feeds it one stdin, and returns what it printed and how it exited
 */
const runOf = async (input: {
  command: string;
  args: string[];
  stdin: string;
}): Promise<{ stdout: string; exitCode: number }> => {
  const child = spawn(input.command, input.args);
  const chunks: Buffer[] = [];
  child.stdout.on('data', (chunk: Buffer) => chunks.push(chunk));
  child.stdin.end(input.stdin);
  const exitCode = await new Promise<number>((settle) =>
    child.once('close', (code) => settle(code ?? 1)),
  );
  return {
    stdout: Buffer.concat(chunks).toString().replace(/\r/g, ''),
    exitCode,
  };
};

const PROBE =
  "node -e \"process.stdin.once('data', (d) => { console.log('tty=' + (process.stdin.isTTY === true) + ' got=' + String(d).trim()); console.error('to-stderr'); process.exit(Number(process.env.PROBE_EXIT || 0)); })\"";

describe('asPtyCommand', () => {
  const dir = genTempDir({ slug: 'pty-command' });

  given('[case1] a line that reads its stdin once', () => {
    when('[t0] it runs bare, fed by a pipe', () => {
      const result = useThen('it sees no tty', async () =>
        runOf({ command: 'sh', args: ['-c', PROBE], stdin: 'swell\n' }),
      );

      then('the child reports no tty, and the piped answer', () => {
        expect(result.stdout).toContain('tty=false got=swell');
      });
    });

    when('[t1] it runs on a pty, fed by a pipe', () => {
      const stderrPath = path.join(dir, 't1.stderr');
      const result = useThen('it sees a tty', async () =>
        runOf({ ...asPtyCommand({ line: PROBE, stderrPath }), stdin: 'swell\n' }),
      );

      then('the child reports a tty, and the piped answer reaches it', () => {
        expect(result.stdout).toContain('tty=true got=swell');
        expect(result.exitCode).toEqual(0);
      });

      then('the piped answer is not echoed back onto stdout', () => {
        expect(result.stdout.split('swell').length - 1).toEqual(1);
      });

      then('stderr lands in its own file, never on the pty', () => {
        expect(result.stdout).not.toContain('to-stderr');
        expect(fs.readFileSync(stderrPath, 'utf8')).toContain('to-stderr');
      });
    });

    when('[t2] the line exits nonzero on a pty', () => {
      const stderrPath = path.join(dir, 't2.stderr');
      const result = useThen('the exit code survives', async () =>
        runOf({
          ...asPtyCommand({ line: `PROBE_EXIT=2 ${PROBE}`, stderrPath }),
          stdin: 'swell\n',
        }),
      );

      then('the pty returns the child exit code', () => {
        expect(result.exitCode).toEqual(2);
      });
    });
  });
});
