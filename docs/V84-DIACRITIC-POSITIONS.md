# v84: portable IPA mark positions

The pre-change v84 commit is `0ea0a1ac3b680d932a52d8710f58c5af75d8a4ff`.
Recovery branch: `backup/v84-before-diacritic-placement-20261215`.
Production v83.34 (`5d7c541a49573d5c24304d5f23bf7c6fca316c0e`) is unchanged.

## Input and preview

`ipa-marks.js` owns 17 same-meaning Unicode position pairs. Choosing above or
below substitutes the appropriate character, including tie bars inside complete
examples. The three ambiguous combining-mark pairs and the primary/secondary
stress pair substitute the other character with a meaning-change advisory.

Right-shoulder letters are distinct from combining marks above. Unsupported
relocation retains the original character and uses display metadata. Its notice
explains both the unanticipated usage and the loss of that position on plain-text
copy. This copy limitation is informational even when combination warnings are
off, and is repeated when copying positioned text. Standard-position input is
unaffected. Ordinary boundary/tone letters remain ordinary text.

Popup previews anchor isolated marks to dotted circles (two for a tie bar).
Canvas ink metrics centre the preview in the existing bubble body; the bubble's
size and screen-placement rules are retained.

## Advisory checks

Checks examine marks attached to the same base, with NFD used for comparison
only. Output is never normalized implicitly. Same-meaning position variants
share an identity. Duplicate and opposing marks are detected even with another
mark between them. Tie bars are compared per pair of endpoints, including a
repeated unfinished tie. Different endpoints and repeated complete examples
remain valid. Missing endpoints/bases are advisory, allowing input in progress
and isolated character demonstrations. Input is not blocked or removed.

Existing redundancy notices remain as fallback advisories. New warnings are
included in all five built-in locale options, the translation master and the
ten-language user template. Custom translation and settings transfer formats
are unchanged.

## Fonts and copy

The renamed OFL derivatives `esaKITs IPA Serif` and `esaKITs IPA Sans` add
U+1ADB and U+1AE0–U+1AE5. Existing outlines and representative shaping are
unchanged. See `fonts/README-IPA.md`, `fonts/OFL-esaKITsIPA.txt` and
`tools/build-extended-ipa-fonts.py` for sources, notices and regeneration.

The font dialog offers the corresponding TTF downloads for other applications.
Real Unicode variants survive plain-text copy; arbitrary display offsets do
not. A matching installed font and the destination application's shaping support
are still required. Microsoft Word itself has not been tested in this environment.

## Verification

- `node qa/mark-positions.cjs`: Unicode mappings, NFC/NFD duplicate comparison,
  opposing marks, tie endpoints, right-shoulder offsets and popup anchors.
- `qa/diacritic-display.cjs`: Chromium/WebKit, mobile/desktop widths, both fonts
  and themes, clipboard strings, warnings, preview ink bounds, undo/redo,
  ten-language Excel import including RTL, and settings-file round-trip.
- Existing font, popup, translation and settings-polish regression checks.
- `python tools/export-translations.py translations.xlsx translations.csv --check`.
- Font-level checks compare all existing outlines and representative HarfBuzz
  output, and check the seven added marks on ten bases in both fonts.

The public release remains pending the paper screenshots and separate approval.
