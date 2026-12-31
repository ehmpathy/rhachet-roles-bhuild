# howto.compare-roadmap-brands

## .what

find a few fonts or colors worth a look, draw them side by side on the real page, and let the sponsor
pick by eye. `rhx roadmap.brand.get options` draws; this brief says what to put in front of them.

```sh
rhx roadmap.brand.get options --fonts.head 'Winky Sans, Gabarito, Onest' --open
rhx roadmap.brand.get options --open \
  --option 'wheat: colors.screen=#FFDEAD, colors.alert=#B0652A' \
  --option 'pond: colors.screen=#C5DAD7, colors.alert=#BD4F2E'
rhx roadmap.brand.set --help     # the call below each option takes it; commit the file it writes
```

## .find fonts

1. **name the feel in two or three words**, from the sponsor's own: "friendly, not comical". the words pick
   the traits to search for:

   | the feel | the traits |
   |---|---|
   | friendly | round bowls, soft corners, open letters |
   | playful | slanted ends, a bounce in the line, odd shapes in `a`, `g`, `r` |
   | calm | even weight, wide space, no tricks |
   | precise | flat ends, square shapes, a tall lowercase |

2. **start from a page the sponsor already likes.** search for the font it uses. a large brand often draws
   its own, which no one else may use; then its traits are the find, and the font is not
3. **search for free kin**: "free fonts like X" and "X google fonts alternative", then check each name
   on <https://fonts.google.com>. the page serves only fonts found there, and names any it lacks
4. **check it has a 600 or 700 weight.** titles are bold, and a font with none gets a faked one
5. **keep one or two that surprise.** nine safe kin look alike; the pick is often the odd one

## .find colors

1. **start from a palette that is already whole**: the org's own site, a logo, an editor theme, a photo of
   a place. eight colors that never met look like it
2. fill the eight roles in this order: `header` and `screen` set the mood, `ink`, `critipath`, and `alert`
   must be read, `backend`, `quiet`, and `paper` step back
3. check the three that must be read:
   - `ink` is text on every other color: a contrast of 7 to 1 against `header` and `paper`
   - `critipath` and `alert` are text and edges: 4.5 to 1 against `paper`. tell each from `ink`, and from
     the other, at a glance: a path is no trouble, so give `alert` alone the warm, loud one
4. 🟡 a color looks different as a thin edge than as a wide band, so judge it on the page, never as a swatch

## .compare them well

- **move one axis at a time**: fonts on one set of colors, then colors on the font that won. two moves at
  once, and no one can say which one they liked
- **four to nine at once.** fewer hides the range; more, and the first is forgotten
- **give each a name**, so the sponsor can say "dune" rather than a hex code
- **the first card is the brand as it is now**, so each option is judged against it. the rest sit two a line on
  a wide screen: name the two that lead first, and they land side by side
- **take the words of the reply as the next search.** "i like its font, less so its colors" is two answers:
  keep the first, and draw options for the second alone
- **let it sit.** draw the winner on a real roadmap with `rhx roadmap.render.set`, and look again later;
  a color that charms among options can tire on a page read each day

## .see also

- `howto.render-a-roadmap` — the brand file, and what each color and font marks
