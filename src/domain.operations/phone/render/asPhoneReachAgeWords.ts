/**
 * .what = an age in whole seconds, as the one coarsest unit a human reads at a glance: 12s, 4m, 2h, 3d
 * .why = a thread line names how long ago a grove last pulled; a reader wants the order of size, not
 *        the exact count
 */
export const asPhoneReachAgeWords = (input: { seconds: number }): string => {
  const seconds = Math.max(0, Math.floor(input.seconds));
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h`;
  return `${Math.floor(seconds / 86400)}d`;
};
