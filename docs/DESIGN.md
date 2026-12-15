# Design System

## Principles

Prioritise security, mobile usability, maintainability by non-developers, accessibility for older users, SEO, low cost, then visual polish. Keep layouts calm and clear. Prefer whitespace, readable typography, and real monastery photography over decoration. Do not treat visual polish as a reason to compromise clarity or accessibility.

The pilot site, Manggala Utama, uses the Manggala preset by default. Presets change design tokens only; they do not change navigation, content order, accessibility behavior, or meaning.

## Theme tokens

Use semantic token names in components, not raw color literals. Manggala values are fixed. The other three palettes are initial proposed presets and must be checked for contrast in implementation.

| Token | Manggala, default | Teratai | Bodhi | Senja |
|---|---|---|---|---|
| Background | `#F8FBFD` | `#FFF9FA` | `#F8FAF5` | `#FFF9F2` |
| Text | `#14283D` | `#3D2433` | `#26372B` | `#342D2B` |
| Primary | `#14618F` | `#8E3F60` | `#426B4A` | `#77513E` |
| Gold | `#8A6A32` | `#76551E` | `#806421` | `#7A5A24` |
| Sky accent | `#76C6F2` | `#9ED5E6` | `#A5C9B0` | `#B7D1D8` |
| Lotus accent | `#EE9CA2` | `#EE9CA2` | `#D7B3A2` | `#E6A49B` |

Sky and lotus accents are for fills and decoration only, never text, icons, borders used as the sole state signal, or essential controls. Use the text token on accent fills and verify contrast. Gold is an accent, not the only signal for a state or action. Primary controls need a contrasting label. Recheck every preset against WCAG 2.2 AA in its actual component context before release.

## Typography

- Primary family: Plus Jakarta Sans for navigation, headings, body copy, form labels, and admin UI.
- Dhamma verse family: Fraunces for the quote text only. Keep source, translator, and controls in Plus Jakarta Sans.
- Body text is at least 17px. Keep line length readable and line spacing generous.
- Use a clear heading hierarchy with one page-level heading, then ordered sections. Do not use heading levels for visual styling alone.
- Allow browser zoom and text scaling to 200% without clipped content or lost functionality. Avoid fixed-height text containers.

## Layout and components

### Global shell

- Header: monastery identity, primary navigation (Home, Programs, Events, Articles, Gallery, About), and a distinct Donation button. At narrow widths, use a labeled, touch-operable menu with an explicit open/close state.
- Footer: News, FAQ, Contact, address, and approved contact channels.
- Use the exact Home section order from `docs/PRD.md`.
- Apply the selected preset consistently to public and admin areas, with sufficient contrast in both.

### Content components

- Cards use a clear title, concise summary, and one obvious action. Entire-card click targets must not hide the accessible name of the action.
- Event cards show date, time, place, and volunteer availability. Clearly communicate when registration is not yet open or has closed.
- The schedule/address strip is concise and remains understandable when stacked on a phone.
- Announcements have readable text, a clear close or dismiss affordance when dismissible, and a visible time-sensitive message. Do not rely on color alone.
- Gallery images use responsive crops without hiding meaningful content; provide alt text and captions where useful.
- Dhamma quotes use Fraunces for the verse and a separate, readable source and translator credit.
- Donation methods clearly separate bank and QRIS instructions. Do not style them as a checkout flow.

### Admin components

- Forms have persistent visible labels, help text where needed, inline validation, and clear save/cancel feedback.
- Use touch-sized actions and responsive layouts. Replace wide tables on phones with stacked records or another no-horizontal-scroll representation.
- Publish, unpublish, Trash, restore, and revision history actions have explicit text labels and confirmation for destructive or consequential changes.
- Keep owner-only controls visibly identified, but still enforce authorization server-side.
- Owner panels use stacked record cards and single-column forms at 360 CSS pixels. Staff deactivation, authenticator reset, donation account edits, and Trash actions include explicit, accessible confirmation text.
- Audit entries use Indonesian action summaries and collapsible, escaped JSON payloads; do not expose audit mutations in the interface.

## Responsive and touch behavior

- Design and test at 360 CSS pixels first, then at wider mobile and desktop sizes.
- Every public and admin screen must work by touch. No horizontal page scroll, clipped essential actions, hover-only tooltips/actions, or pointer-precision gestures.
- Make interactive targets at least 48 by 48 CSS pixels where practical, with enough spacing to avoid accidental activation.
- Keep the main content in a readable single-column flow at narrow widths. Navigation, cards, forms, gallery, dialogs, tables, and admin actions must reflow rather than overflow.
- Do not rely on a desktop sidebar, multi-column table, or hover state to expose essential admin functions.

## Accessibility

Target WCAG 2.2 AA for public and admin screens.

- Meet text contrast of at least 4.5:1 for normal text and 3:1 for large text, and non-text contrast requirements for controls and focus indicators.
- Preserve visible keyboard focus and complete keyboard operation. Do not trap focus outside a correctly managed dialog.
- Use semantic landmarks, descriptive headings, accessible names, form labels, announced validation errors, and status messages that work with screen readers.
- Do not convey state, urgency, or action by color alone. Respect reduced motion and do not use motion as the sole way to reveal information.
- Provide text alternatives for meaningful images and mark decorative images appropriately.
- Test browser zoom, text resizing, keyboard navigation, and screen-reader labels in addition to visual checks.

## Icons, imagery, and anti-slop rules

- Use a single standard icon library: Lucide, only for functional UI icons paired with visible text labels.
- No hand-drawn or AI-generated custom SVGs, illustrations, or decorative icons. Do not introduce a second icon library.
- Do not use long decorative horizontal rules, divider ornaments, decorative arrows, gradient blobs, or generic template ornaments. Use whitespace, typography, and real photography.
- Do not use em dashes or text arrows in Indonesian UI copy, headings, or descriptions. Use standard punctuation naturally.
- Avoid decorative-only emoji in interface labels. Icons never replace the text label for an important action.

## Indonesian copy

- Launch UI language is Indonesian. Keep strings centralised for future i18n; do not scatter user-facing text through components.
- Use plain, respectful, consistent language. Prefer short labels and direct instructions, especially in admin forms and validation.
- Do not use em dashes or text arrows in any Indonesian UI copy, headings, or descriptions.
- Keep terminology consistent across navigation, page titles, buttons, empty states, errors, and confirmations.
- Technical prose, code, comments, architecture, and documentation remain in English.
