# v84 pinch smoothing

Before: `9958aa003cc22848b70317b1245bc4e5436857d5`.
Backup: `backup/v84-before-pinch-smoothing-20261215`.
Production v83.34 is unchanged.

## Cause and change

Normal-view touch moves previously resized the chart shell, reported its new
transformed height to the parent iframe, and scrolled the parent immediately.
The asynchronous iframe-height updates could clamp or undo the scroll correction
while the next touch move used the resulting coordinates.

The shell and iframe now keep their existing height for the gesture. A translated
chart transform keeps the same chart point under the moving fingers without
scrolling the parent. Transform writes are coalesced with requestAnimationFrame.
Normal information typography is restored before entering the existing enlarged
viewer on release. Pending changes are flushed on touch transitions and cancelled
if the viewer is opened through another control.

In the enlarged viewer, scaling and anchor scroll correction share one paint.
Touch moves are coalesced; the minimap is updated after the corrected position.
Native scroll anchoring is disabled in this explicitly controlled viewport.
Pending work is cancelled on close. Footer font sizing still follows the zoom,
and vowel coordinates and chart geometry are unchanged.

## Verification

`qa/pinch-smoothing.cjs` covers Chromium and WebKit at widths 320, 393 and 1280,
both themes, inline and enlarged gestures, moving finger anchors, final moves
before release, two-to-one-finger transitions, closing with a queued paint,
opening the viewer during an inline gesture, input preservation and vowel SVG
positions. Chromium also receives trusted touch input through CDP.

A deterministic comparison sends 40 moves in five paint intervals:

| Measurement | Before | After |
| --- | ---: | ---: |
| Inline transform writes | 40 | 5 |
| Mid-gesture iframe-height reports | 55 | 0 |
| Maximum sampled vertical anchor error | about 153 px | below 0.01 px |

In enlarged-view burst tests, 12 moves produce one transform write, with anchor
error below 0.7 px in both engines. These are controlled browser measurements,
not a claim about every device's frame rate. iPhone Safari hardware validation
remains a user review step.

Existing `qa/desktop-zoom.cjs` checks mouse, wheel, keyboard, slider and touch
profiles. Its version assertion now reflects the v84 preview.

Run with a server at the default APP_URL:

```sh
node qa/pinch-smoothing.cjs
node qa/desktop-zoom.cjs
```

Optional PINCH_BASELINE_URL enables the before/after diagnostic. CHROMIUM_PATH
can select a locally installed Chromium executable for the pinch suite.
