import { asPhoneStopPayload } from './asPhoneStopPayload';

/**
 * .what = the Stop hook input claude code publishes as its contract, verbatim
 * .why = `session_id` and `stop_hook_active` drive the ledger and the no-loop guard; their real
 *        names, types, and place are pinned from the vendor, never typed by hand
 * .real = the "Stop input" example of https://code.claude.com/docs/en/hooks, read 2026-12-01.
 *         a live capture needs a headless claude spawn per run; a drift of either field is
 *         caught loud at the read (`getPhoneStopPayloadFromStdin` `[case6]`), never silent
 */
const PAYLOAD_PUBLISHED_CLAUDE_CODE_STOP = {
  session_id: 'abc123',
  transcript_path:
    '~/.claude/projects/.../00893aaf-19fa-41d2-8238-13269b9b3ca0.jsonl',
  cwd: '/Users/...',
  permission_mode: 'default',
  hook_event_name: 'Stop',
  stop_hook_active: true,
  last_assistant_message: "I've completed the refactoring. Here's a summary...",
  background_tasks: [
    {
      id: 'task-001',
      type: 'shell',
      status: 'running',
      description: 'tail logs',
      command: 'tail -f /var/log/syslog',
    },
  ],
  session_crons: [
    {
      id: 'cron-001',
      schedule: '0 9 * * 1-5',
      recurring: true,
      prompt: 'check the build',
    },
  ],
};

const TEST_CASES = [
  {
    description: 'the Stop input claude code publishes reads both facts',
    given: { text: JSON.stringify(PAYLOAD_PUBLISHED_CLAUDE_CODE_STOP) },
    expect: { session: 'abc123', isStopAgain: true },
  },
  {
    description: 'a first stop names its session',
    given: { text: '{"session_id":"abc-123","stop_hook_active":false}' },
    expect: { session: 'abc-123', isStopAgain: false },
  },
  {
    description: 'a stop claude already blocked reads as a stop again',
    given: { text: '{"session_id":"abc-123","stop_hook_active":true}' },
    expect: { session: 'abc-123', isStopAgain: true },
  },
  {
    description: 'a payload with extra fields keeps the two it reads',
    given: {
      text: '{"session_id":"abc-123","stop_hook_active":false,"transcript_path":"/x","hook_event_name":"Stop"}',
    },
    expect: { session: 'abc-123', isStopAgain: false },
  },
  {
    description:
      'a payload with neither field reads as no session, a first stop',
    given: { text: '{}' },
    expect: { session: null, isStopAgain: false },
  },
  {
    description: 'an empty session id reads as no session',
    given: { text: '{"session_id":"","stop_hook_active":false}' },
    expect: { session: null, isStopAgain: false },
  },
  {
    description: 'empty stdin reads as no session, a first stop',
    given: { text: '' },
    expect: { session: null, isStopAgain: false },
  },
  {
    description: 'a text that is not json reads as no session, a first stop',
    given: { text: 'not json at all' },
    expect: { session: null, isStopAgain: false },
  },
  {
    description: 'a field of the wrong type fails the shape, and reads as none',
    given: { text: '{"session_id":42,"stop_hook_active":"yes"}' },
    expect: { session: null, isStopAgain: false },
  },
];

describe('asPhoneStopPayload', () => {
  TEST_CASES.forEach((thisCase) =>
    test(thisCase.description, () => {
      expect(asPhoneStopPayload({ text: thisCase.given.text })).toEqual(
        thisCase.expect,
      );
    }),
  );
});
