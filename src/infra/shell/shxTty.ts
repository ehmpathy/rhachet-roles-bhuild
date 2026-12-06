import { spawn } from 'child_process';

/**
 * .what = runs one shell command attached to this process's terminal, and waits for its exit
 * .why = a keyrack write prompts the human for a secret at a hidden prompt; with stdio inherited,
 *        the secret goes from the human's keys straight to the keyrack and never through this
 *        process's memory or output
 */
export const shxTty = (command: string): Promise<{ exitCode: number }> =>
  new Promise((done, fail) => {
    const child = spawn(command, { shell: true, stdio: 'inherit' });
    child.on('error', fail);
    child.on('exit', (code) => done({ exitCode: code ?? 1 }));
  });
