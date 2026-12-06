import { ConstraintError, MalfunctionError } from 'helpful-errors';
import { given, then, when } from 'test-fns';

import { isPhoneMalfunction } from '../../render/isPhoneMalfunction';
import { genPhoneSlackAuthError } from './genPhoneSlackAuthError';

const REACH = 'phone://slack=sandpine';

describe('genPhoneSlackAuthError', () => {
  given('[case1] slack gave its own no', () => {
    when('[t0] the token is rejected', () => {
      const error = genPhoneSlackAuthError({
        outcome: { kind: 'NOT_OK', error: 'invalid_auth' },
        reach: REACH,
        workspace: 'sandpine',
        key: 'PHONE_SLACK_BOT_TOKEN',
      });

      then('it is a ConstraintError that names slack word and the fix', () => {
        expect(error).toBeInstanceOf(ConstraintError);
        expect(error.message).toContain(
          `slack did not accept the token for ${REACH}: invalid_auth`,
        );
        expect(error.message).toContain(
          `rhx phone.auth set --reach ${REACH} --key PHONE_SLACK_BOT_TOKEN`,
        );
      });

      then('the message a human reads matches the snapshot', () => {
        expect(error.message).toMatchSnapshot();
      });
    });

    when('[t1] the app token is rejected at the socket open', () => {
      const error = genPhoneSlackAuthError({
        outcome: { kind: 'NOT_OK', error: 'invalid_auth' },
        reach: REACH,
        workspace: 'sandpine',
        key: 'PHONE_SLACK_APP_TOKEN',
      });

      then('the fix names the app token, never the bot token', () => {
        expect(error).toBeInstanceOf(ConstraintError);
        expect(error.message).toContain(
          `rhx phone.auth set --reach ${REACH} --key PHONE_SLACK_APP_TOKEN`,
        );
        expect(error.message).not.toContain('PHONE_SLACK_BOT_TOKEN');
      });
    });
  });

  given('[case2] slack gave no verdict', () => {
    const asError = (
      outcome: Parameters<typeof genPhoneSlackAuthError>[0]['outcome'],
    ) =>
      genPhoneSlackAuthError({
        outcome,
        reach: REACH,
        workspace: 'sandpine',
        key: 'PHONE_SLACK_BOT_TOKEN',
      });
    const RERUN = `rhx phone.auth gen --reach ${REACH} --vault <vault>`;

    when('[t0] slack is unreachable', () => {
      const error = asError({
        kind: 'UNREACHABLE',
        reason: 'network: ECONNREFUSED',
      });

      then('it is a MalfunctionError, not judged, safe to rerun', () => {
        expect(error).toBeInstanceOf(MalfunctionError);
        expect(isPhoneMalfunction(error)).toEqual(true);
        expect(error.message).toContain(
          `slack unreachable (network: ECONNREFUSED); the token for ${REACH} was not judged`,
        );
        expect(error.message).toContain(
          `safe to rerun once slack answers: ${RERUN}`,
        );
        expect(error.message).not.toContain('UNREACHABLE');
      });

      then('the message a human reads matches the snapshot', () => {
        expect(error.message).toMatchSnapshot();
      });
    });

    when('[t1] slack gives no answer', () => {
      const error = asError({ kind: 'TIMEOUT' });

      then('it is a MalfunctionError in the words of phone.text', () => {
        expect(error).toBeInstanceOf(MalfunctionError);
        expect(error.message).toContain(
          'no answer from slack in 10 s; the token for',
        );
        expect(error.message).not.toContain('TIMEOUT');
      });

      then('the message a human reads matches the snapshot', () => {
        expect(error.message).toMatchSnapshot();
      });
    });

    when('[t2] slack answers http 503, or http 404', () => {
      const server = asError({ kind: 'HTTP', status: 503 });
      const other = asError({ kind: 'HTTP', status: 404 });

      then('each is a MalfunctionError that names the status', () => {
        expect(server).toBeInstanceOf(MalfunctionError);
        expect(server.message).toContain(
          'slack answered http 503; the token for',
        );
        expect(other).toBeInstanceOf(MalfunctionError);
        expect(other.message).toContain('slack answered http 404');
      });

      then('each message a human reads matches the snapshot', () => {
        expect({
          http503: server.message,
          http404: other.message,
        }).toMatchSnapshot();
      });
    });

    when('[t3] slack limits the rate', () => {
      const error = asError({ kind: 'LIMITED', retryAfterS: 30 });

      then('it is a MalfunctionError that says to wait, then rerun', () => {
        expect(error).toBeInstanceOf(MalfunctionError);
        expect(error.message).toContain('slack rate limit; the token for');
        expect(error.message).toContain(`wait 30 s, then rerun: ${RERUN}`);
        expect(error.message).not.toContain('LIMITED');
      });

      then('the message a human reads matches the snapshot', () => {
        expect(error.message).toMatchSnapshot();
      });
    });

    when('[t4] slack says internal_error or ratelimited as ok:false', () => {
      const internal = asError({ kind: 'NOT_OK', error: 'internal_error' });
      const limited = asError({ kind: 'NOT_OK', error: 'ratelimited' });

      then('each is a MalfunctionError, no verdict on the token', () => {
        expect(internal).toBeInstanceOf(MalfunctionError);
        expect(isPhoneMalfunction(internal)).toEqual(true);
        expect(internal).not.toBeInstanceOf(ConstraintError);
        expect(internal.message).toContain(
          `slack said internal_error; the token for ${REACH} was not judged`,
        );
        expect(internal.message).toContain(
          `safe to rerun once slack answers: ${RERUN}`,
        );
        expect(limited).toBeInstanceOf(MalfunctionError);
        expect(limited.message).toContain(
          `slack said ratelimited; the token for ${REACH} was not judged`,
        );
        expect(limited.message).toContain(`wait 30 s, then rerun: ${RERUN}`);
      });

      then('each message a human reads matches the snapshot', () => {
        expect({
          internalError: internal.message,
          ratelimited: limited.message,
        }).toMatchSnapshot();
      });
    });
  });
});
