import { isPhoneMalfunction } from '@src/domain.operations/phone/render/isPhoneMalfunction';
import { isPhoneRefusal } from '@src/domain.operations/phone/render/isPhoneRefusal';

/**
 * .what = prints a phone refusal's or malfunction's 🦫 vibe line and a blank line, then rethrows
 *         a refusal, or prints a malfunction whole and sets exit 1
 * .why = a phone error reads as the vibe, a blank line, then `✋ ConstraintError: ...` (or
 *        `💥 MalfunctionError: ...`) and its tree. the shared cli wrapper prints a refusal and
 *        exits 2, so this adds only the vibe. a phone malfunction is a fault of slack or the
 *        keyrack with its cure in the message, so a human needs no stack frames: it prints the
 *        message once, as `phone.text` prints a FAULTED text, and exits 1
 * .note = `printError` is stderr by default; a test injects its own to read the lines
 */
export const withPhoneRefusalVibe =
  (
    logic: () => Promise<void>,
    context: { printError: (line: string) => void } = {
      printError: (line) => console.error(line),
    },
  ) =>
  async (): Promise<void> => {
    try {
      await logic();
    } catch (error) {
      if (isPhoneMalfunction(error)) {
        context.printError(`🦫 ${error.phoneVibe}\n`);
        context.printError(
          error.message.includes('💥') ? error.message : `💥 ${error.message}`,
        );
        process.exitCode = 1;
        return;
      }
      if (isPhoneRefusal(error)) context.printError(`🦫 ${error.phoneVibe}\n`);
      throw error;
    }
  };
