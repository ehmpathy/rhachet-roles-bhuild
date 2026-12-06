/**
 * .what = the one line keyrack gave for an unlock that failed, out of the whole fault text
 * .why = a failed shell call carries its command, keyrack's error header, a json of metadata, and
 *        its argv; a human needs only keyrack's own headline to know why the vault stayed shut
 * .note = keyrack heads its error with a glyph and a class (`💥 UnexpectedCodePathError: …`); the
 *         words after the class are the cause. with no such header, the first line that is not the
 *         shell's own `Command failed:` preamble stands in
 */
export const asKeyrackUnlockCause = (input: { fault: string }): string => {
  const lines = input.fault
    .split('\n')
    .filter((line) => line.trim().length > 0);

  // keyrack's error header names the cause after its class
  for (const line of lines) {
    const header = /^(?:💥|✋)\s*\w*Error:\s*(.+)$/u.exec(line.trim());
    if (header) return header[1]!.trim();
  }

  // else the first line that is not the shell preamble
  const plain = lines.find(
    (line) => !line.trim().startsWith('Command failed:'),
  );
  return (plain ?? input.fault).trim();
};
