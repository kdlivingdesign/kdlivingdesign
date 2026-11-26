# Design and code
Create a modern, premium, responsive design matching the brand and assets.
Keep code readable, maintainable, accessible, secure, and performant.

Build fluid layouts with breakpoints based on content and available space,
rather than device resolutions. Combine root `rem` scaling with `%`, `fr`,
`minmax()`, `auto-fit`, `auto-fill`, intrinsic sizing, and container queries
as appropriate. Keep components reusable across containers. Let larger
layouts gain width, columns, spacing, and proportional UI scale. Use
`max-width` for readability or composition while avoiding overflow, excessive
stretching, tiny or oversized UI, long lines, and unnecessary empty space.

Set root `rem` scaling in `globals.css` by CSS viewport width, independently
of layout breakpoints. Apply each minimum-width override until the next:

| Minimum viewport width | `1rem` |
| --- | --- |
| Default (below `1920px`) | `16px` |
| `1920px` | `18px` |
| `2560px` | `24px` |
| `3200px` | `28px` |
| `3840px` | `34px` |
| `4800px` and above | `40px` |

Values assume a `16px` browser default; preserve user font preferences and
verify usability with browser zoom, OS scaling, accessibility settings,
and high-DPI displays.

Follow existing styling and global conventions, including the body
background. Prefer colocated CSS Modules for styled TSX components when
they suit the project.

Centralize tokens for typography, spacing, sizing, icons, controls,
interaction targets, and radii in `globals.css`. Control all font sizes
through shared variables or global typography rules; allow hardcoded
component font sizes only with clear justification. Keep font sizes between
`1rem` and `2.6rem` at every breakpoint; do not use `clamp()` for typography.

Prefer Lucide Icons, installing the appropriate package when needed. Keep
icon style and meaning consistent. Replace redundant text with intuitive
icons where clarity improves; retain useful visible labels and give
icon-only controls accessible names.

Give every password field across the frontend and CMS a show/hide icon
button. Mask passwords by default. Make the toggle keyboard/touch accessible
and label its current action, without submitting the form or changing the
entered value.

Limit hover effects to input that supports true hover. Use tap, active, and
appropriate focus states for touch interactions. Prevent hover styles from
sticking after taps, including on devices with mixed inputs, and keep
keyboard focus visible.

Build smooth, accessible frontend and CMS drawers that slide in and out from
a suitable screen edge. Use responsive sizing, consistent styling, and performant
`transform`/`opacity` animations; respect reduced motion. Support keyboard,
touch, Escape dismissal where applicable, and focus management on open/close.
When a drawer blocks the page, contain focus and background scrolling while
keeping drawer content scrollable. Prioritize frontend visual polish and
CMS clarity/efficiency. Share useful behavior without over-abstracting.

## Caching and browser storage

Reduce database reads, API calls, and bandwidth while keeping data reliable
and current. Reduce duplicate requests and oversized responses before
adding cache layers. Prefer:

- Public content: share cached public data across visitors.
- CMS: reuse loaded data; invalidate or refresh affected records, lists,
  and public caches after successful changes.
- Browser storage: use selectively for preferences and draft recovery.

Choose mechanisms, refresh strategies, and cache duration based on actual
usage, freshness needs, and data sensitivity. Improve on any supplied
reference project where useful.

Keep private data out of public caches and prevent browser storage from
exposing it across accounts. Preserve unsaved work during refreshes and
recovery; resolve conflicts with newer saved data without silently
overwriting either. Clearly identify stale data and connection failures,
with practical retry or recovery options.

## Homepage hero slider

Place a hero slider at the top of the homepage. Use `3:1` desktop banners;
on mobile, crop equally from left and right into a centered `16:9` frame
without distorting the images.

Use Motion for smooth, performant fade transitions and rotate using the
interval saved in the CMS. Support mouse dragging, touch swiping, and
keyboard navigation, with clickable dots identifying the current slide.

Show only the navigation dots below the banner. Keep visible banners rotating at the saved intervals during hover, focus and dragging, and continue from each manually selected slide. Suspend background work while the slider is offscreen or the tab is hidden. Disable fades for reduced motion and use Thai or English accessibility labels matching the active language. Handle zero or one enabled slide gracefully.

Place centered dots below the banner, followed by the centered eyebrow,
heading, introduction text, and action buttons. Keep hero copy outside the
images.

Generate five high-quality initial banners matching the visual identity.
Keep important subjects inside the center-safe mobile crop (roughly the
middle `59%` of a `3:1` banner's width). Review each image in both aspect
ratios so its composition remains balanced after cropping.

## Floating showroom chat

Open showroom chat directly from the bottom-right button. Use enabled CMS
channels for contact links. Hide the button when no channels are available
or when a dialog, mobile menu, or page transition obstructs it.

Support touch and keyboard activation, Thai and English labels, and reduced
motion. Return focus to the launcher when the visitor uses Close or Escape.
