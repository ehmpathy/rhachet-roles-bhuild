import type { PhoneContext } from '../PhoneContext';
import { genPhoneRefusal } from '../render/genPhoneRefusal';
import type { PhoneAdapterAny } from './PhoneAdapter';

/**
 * .what = the adapter for a first key, or the refusal that lists every known one
 * .why = an unknown first key is a typo or an app the phone does not reach yet; either way the
 *        sender sees the names that do work
 */
export const getOnePhoneAdapter = (
  input: {
    name: string;
    raw: string;
  },
  context: Pick<PhoneContext, 'adapters'>,
): PhoneAdapterAny => {
  const adapter = context.adapters[input.name];
  if (adapter) return adapter;
  throw genPhoneRefusal({
    vibe: 'bummer, the phone reaches no app by that name',
    headline: `${input.raw} names an app the phone does not reach`,
    nodes: [
      {
        text: `fault: no app named ${input.name}; a typo, or one not supported yet`,
      },
      {
        text: 'the apps the phone reaches',
        children: Object.keys(context.adapters)
          .sort()
          .map((name) => ({ text: `phone://${name}=…` })),
      },
    ],
  });
};
