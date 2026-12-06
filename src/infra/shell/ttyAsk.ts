import { createInterface } from 'readline';

/**
 * .what = asks the human one question at the terminal, and reads one line back
 * .why = a choice with no default (which vault keeps a key) is the human's to make; the ask names
 *        each option at the moment it is owed, so the human need not rerun with a flag
 *
 * .note = the answer is visible as it is typed: never ask for a secret here (shxTty is for those)
 * .note = an input that ends with no line answers '' so the caller refuses, never waits forever
 * .note = the prompt goes to stdout: `rhachet run` streams stdout live but buffers stderr until
 *         exit, so a prompt on stderr is unseen while the human is asked
 * .note = a line break always follows the answer, so the next line never joins the prompt
 */
export const ttyAsk = (input: {
  question: string;
}): Promise<{ answer: string }> =>
  new Promise((done) => {
    const reader = createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    const answers: string[] = [];
    reader.on('close', () => {
      if (!process.stdin.isTTY) process.stdout.write('\n');
      done({ answer: answers[0] ?? '' });
    });
    reader.question(input.question, (answer) => {
      answers.push(answer);
      reader.close();
    });
  });
