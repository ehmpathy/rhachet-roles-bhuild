/**
 * .what = wraps a shell line so it runs on a pseudo terminal, its stdin a tty the way a human's is
 * .why = the phone's human-only acts (a slack grant, `phone.auth`) require a real tty on stdin, and
 *        refuse any env flag in its place; a journey that plays the human must hand the skill one.
 *        util-linux `script` opens the pty and copies the pipe it is fed onto it
 *
 * .note = only stdin and stdout ride the pty: the line's stderr goes to `stderrPath`, so a journey
 *         still reads the two streams apart. read stdout, strip `\r`, and read stderr from the file
 * .note = `--echo never` keeps the pty from an echo of the piped answer, so a secret fed on stdin
 *         never lands in stdout
 * .note = `-e` returns the child's own exit code; `/dev/null` drops the typescript file
 */
export const asPtyCommand = (input: {
  line: string;
  stderrPath: string;
}): { command: string; args: string[] } => ({
  command: 'script',
  args: [
    '-qe',
    '--echo',
    'never',
    '-c',
    `${input.line} 2>'${input.stderrPath}'`,
    '/dev/null',
  ],
});
