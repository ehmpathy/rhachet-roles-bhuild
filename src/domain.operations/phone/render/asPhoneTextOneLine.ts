/**
 * .what = a text's words on one display line, each line break shown as ` ⏎ `
 * .why = a tree branch is one line; the words keep their breaks visible, never lost
 */
export const asPhoneTextOneLine = (input: { what: string }): string =>
  input.what.split('\n').join(' ⏎ ');
