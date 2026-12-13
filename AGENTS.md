# Project rules

- Lesson steps come only from `src/lib/lesson-steps.ts` (video, interaction); never read `lessons.required_steps` to decide the flow. Why: retired steps must not reappear from legacy rows.
- Retired lesson tables/columns (lesson_situations, lesson_sections, lesson_subtopics, content_md, pdf_url) are kept for data preservation but unused; do not query or drop them. Why: owner chose to keep old data.
- Keep public/favicon.svg and its square PNG fallback derived from LogoMark, with the root icon links versioned when changed. Why: the browser tab must match the header mark without stale cached icons.
- Keep SEO metadata in each public route's head(), canonical URLs on leaf routes only, and site identity JSON-LD in the root. Why: crawlers need consistent names without duplicate canonical tags or unsupported claims.
- List only confirmed public entry pages in public/sitemap.xml; exclude accounts, admin pages, searches and certificate validation. Why: discovery must not advertise private or parameter-dependent pages.

- Share cards for modules and the library use the header brand artwork in a 1200×630 PNG, with image tags on leaf routes only. Why: social crawlers need lightweight absolute image URLs without leaking cards into unrelated pages.
