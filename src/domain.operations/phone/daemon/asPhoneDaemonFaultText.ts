/**
 * .what = the text of a fault for a daemon log line: its whole stack
 * .why = a fault logged as one stringified line can not be diagnosed; the stack names where it threw
 */
export const asPhoneDaemonFaultText = (input: { error: unknown }): string =>
  input.error instanceof Error
    ? (input.error.stack ?? input.error.message)
    : String(input.error);
