# IPA webfonts

Doulos SIL remains the default; Andika provides a sans-serif alternative. The existing Doulos SIL webfont and OFL notice are retained.

Andika Regular 7.000 is copied unmodified from the official SIL package:
https://software.sil.org/downloads/r/andika/Andika-7.000.zip

The regular WOFF2 file and its OFL.txt are included. No other Andika styles are bundled.

ipa-font-coverage.json stores Unicode cmap ranges extracted from both font files, used by QA to verify coverage of every chart input target. Glyph silhouettes and rule cutouts are measured with the selected webfont.

## Unicode 17 IPA extensions

The application uses esaKITs IPA Serif and esaKITs IPA Sans, renamed OFL
derivatives of Doulos SIL Regular 7.000 and Andika Regular 7.000. The original
font files and their notices remain available as the reproducible inputs.

Seven upper marks are encoded at their assigned Unicode characters, U+1ADB and
U+1AE0-U+1AE5. The source marks are U+031E, U+0318, U+0319, U+0320, U+033A,
U+033B and U+033C. Their outlines are translated upwards without reflection.
The existing above-mark GPOS anchors and stacking rules are extended to them.

Build using tools/build-extended-ipa-fonts.py with fonttools[woff] and brotli,
then regenerate display outlines with tools/generate-positioned-diacritics.py.
The TTF files are available in the font information dialog for desktop use.
To display these seven marks in Word, install and select the corresponding
esaKITs font. Plain-text copy carries Unicode characters, not a font file.
See OFL-esaKITsIPA.txt for the modifications and licensing.
