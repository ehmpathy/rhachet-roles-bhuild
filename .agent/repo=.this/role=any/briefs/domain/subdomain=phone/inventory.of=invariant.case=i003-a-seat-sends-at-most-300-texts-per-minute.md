# i003 — a seat sends at most 300 texts to humans per minute

## .statement

within any one-minute window, one seat sends at most 300 texts to humans. a send past that cap is refused, never queued, and names when the seat may send again.

## .baseline

a seat in a loop sends its 301st text within a minute. that text is REFUSED, and the reason names the wait.

## .boundary cases

- two sends of one seat at the same instant → each counts; the cap never reads low
- a re-run of one send → counts once
- the sends of another seat → never count toward this seat's cap
- clone-to-clone texts → never count; the cap guards the human's slack
