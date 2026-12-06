/**
 * .what = a key name with its reach's values appended: PHONE_SLACK_MEMBER__sandpine__bert
 * .why = a vault that refuses a reach still must keep keys for several reaches apart; the reach's
 *        values ride in the name instead. each adapter's address cast admits only plain names as
 *        values (slack: `phone://slack=<w>/member=<n>`), so the scoped name stays inside the ssm
 *        param charset ([a-zA-Z0-9_.-/])
 */
export const asPhoneKeyNameScoped = (input: {
  key: string;
  reach: string;
}): string => {
  const values = input.reach
    .slice('phone://'.length)
    .split('/')
    .flatMap((segment) => {
      const at = segment.indexOf('=');
      return at < 1 ? [] : [segment.slice(at + 1)];
    });
  return [input.key, ...values].join('__');
};
