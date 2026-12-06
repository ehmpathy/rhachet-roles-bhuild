import { assertPhoneTextHasNoSecret } from '../text/assertPhoneTextHasNoSecret';
import type { PhoneAdapter } from './PhoneAdapter';

/**
 * .what = the adapter, with a secret gate on its emit and its reply
 * .why = the gate belongs where every path must pass: the registry hands out only gated adapters,
 *        so a direct emit with a token in the body is refused as surely as one through the send
 */
export const genPhoneAdapterGated = (input: {
  adapter: PhoneAdapter;
}): PhoneAdapter => {
  const { adapter } = input;
  const { reply } = adapter;
  return {
    ...adapter,
    emit: async (args, context) => {
      assertPhoneTextHasNoSecret({ what: args.record.what });
      return adapter.emit(args, context);
    },
    reply: reply
      ? async (args, context) => {
          assertPhoneTextHasNoSecret({ what: args.record.what });
          return reply(args, context);
        }
      : null,
  };
};
