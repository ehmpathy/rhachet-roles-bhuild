# F30 — the clock seam ships in the module, read only as whole epoch seconds

- **the fork**: `RADIO_HELD_REMINDER_NOW` sets the clock of both halves of the stop reminder; a stray exported value would pin the clock (r11.nitpick.4 i003, r11.nitpick.2 i004). options: (a) gate the seam behind a test-only flag, or drop it and inject the clock in-process · (b) keep the seam, read it only when it is a whole count of epoch seconds, and name it in each header
- **taken**: (b). the hook suite runs the real bash front and the built module as separate processes, so the clock can only cross by env; a second gate var is one more name a stray export could set. a malformed value falls back to the real clock in both halves (`^[0-9]+$`), and the module header names the seam
- **rework**: clean — one more env check in each half
- **confidence**: 75%
- **where**: item 35, `radioTaskHeldReminder.ts`, `stop.radio-held-reminder.sh`
- **verdict**: —
