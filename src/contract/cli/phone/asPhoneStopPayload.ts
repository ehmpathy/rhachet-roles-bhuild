import { z } from 'zod';

const schemaOfPayload = z.object({
  session_id: z.string().nullable().optional(),
  stop_hook_active: z.boolean().nullable().optional(),
});

/**
 * .what = the two facts the stop hook reads from claude's Stop payload text
 * .why = `session_id` keys the once-per-session ledger; `stop_hook_active` says claude already
 *        blocked this stop once, so a why-not must not block it again
 * .note = an empty text, a text that is not json, or a shape that does not parse reads as no
 *         session and a first stop: the safe miss is one extra notice, never a silent stop
 */
export const asPhoneStopPayload = (input: {
  text: string;
}): { session: string | null; isStopAgain: boolean } => {
  const parsed = schemaOfPayload.safeParse(
    ((): unknown => {
      try {
        return JSON.parse(input.text);
      } catch (error) {
        // a payload that is not json reads as none; any other fault is real
        if (error instanceof SyntaxError) return null;
        throw error;
      }
    })(),
  );
  if (!parsed.success) return { session: null, isStopAgain: false };
  return {
    session: parsed.data.session_id || null,
    isStopAgain: parsed.data.stop_hook_active === true,
  };
};
