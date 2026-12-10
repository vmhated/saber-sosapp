# Project rules

- Lesson steps come only from `src/lib/lesson-steps.ts` (video, interaction); never read `lessons.required_steps` to decide the flow. Why: retired steps must not reappear from legacy rows.
- Retired lesson tables/columns (lesson_situations, lesson_sections, lesson_subtopics, content_md, pdf_url) are kept for data preservation but unused; do not query or drop them. Why: owner chose to keep old data.
