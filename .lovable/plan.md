# Plan - Redesign Hero Section

Redesign the Hero section of the landing page to fix typography clipping and improve the visual layout, ensuring a premium "S.O.S Saber" feel.

## Proposed Changes

### 1. Hero Layout Refactoring
- Replace the current bento-style grid in the Hero with a more flexible, asymmetrical layout.
- Separate the text content and the instructor image into distinct, well-defined zones to prevent overlap issues.
- Use `relative` positioning and `z-index` more effectively to ensure text always stays on top and is fully visible.

### 2. Typography & Header Redesign
- Simplify the `h1` styling to remove redundant `style` overrides that might be conflicting with Tailwind classes.
- Use `text-wrap: balance` (standard CSS via Tailwind `text-balance`) but ensure the container is wide enough.
- Remove `pr-6 sm:pr-10` and instead use proper margin/gap management.

### 3. Visual Enhancements
- Refine the instructor image presentation, using a cleaner mask or a more integrated background effect instead of just a raw `drop-shadow` that might be causing layout shifts.
- Enhance the "Premium" look with subtle glassmorphism and improved spacing.

## Technical Details
- Modify `src/routes/index.tsx` to rewrite the `Landing` component's Hero section (lines 145-293).
- Use `max-w-screen-2xl` for the hero container.
- Adjust fluid typography values in `src/styles.css` if necessary to ensure stability.

## Verification Plan
- Use Playwright to capture screenshots at `380px`, `768px`, and `1440px`.
- Specifically check the end of the `h1` string for any clipping.
- Verify the mobile "hamburger" or capsule nav interaction.
