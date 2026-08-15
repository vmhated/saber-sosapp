# CMS Educacional S.O.S Saber - Implementation Plan

Implement a full Content Management System (CMS) for Super Admins to manage modules, lessons, quizzes, and multimedia content directly through the UI.

## User Review Required

> [!IMPORTANT]
> The current database uses `super_admin` (lowercase) for roles. I will use this internally but display it as "SUPER ADMIN" in the UI as requested.

## Proposed Changes

### 1. Database & Security
- **Content History**: Create `public.content_history` table to track changes (user, timestamp, entity, snapshot).
- **RLS Policies**: Verify and update all policies to ensure `super_admin` has full `ALL` access to educational tables.
- **Grants**: Ensure `GRANT ALL` on all new and existing educational tables for `authenticated` (filtered by role) and `service_role`.

### 2. Server-Side Logic (TanStack Start)
- **CMS Functions**: Create `src/lib/cms.functions.ts` to handle:
    - Draft/Publish workflows for Modules and Lessons.
    - Version snapshotting and restoration.
    - YouTube metadata extraction and validation.
    - Reordering logic for lessons and content items.

### 3. Admin UI Hub
- **Admin Dashboard**: New route `/admin/dashboard` with high-level metrics (Modules published, drafts, pending reviews).
- **Content Management Hub**: Route `/admin/content` featuring a visual tree of the educational structure.
- **History & Versioning**: Timeline view of changes with "Restore" capabilities.

### 4. Contextual Editing
- **Floating Edit Button**: A discrete "✏️ Editar conteúdo" button visible ONLY to Super Admins on student-facing module and lesson pages.
- **Side Panel (Sheet)**: Quick edit interface for titles, descriptions, and status without leaving the page.
- **Full Editor**: Dedicated routes for complex content editing (quizzes, interactive situations).

### 5. Media & Interactive Content
- **YouTube Integration**: Intelligent URL detection, thumbnail preview, and duration extraction.
- **Rich Text**: Markdown-based editor with live preview, consistent with existing styling.
- **Interactive Situations**: Form-based editor for practical scenarios and alternatives.

## Technical Details

### Database Schema (Migration)
```sql
CREATE TABLE public.content_history (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_type text NOT NULL, -- 'module', 'lesson', 'quiz', 'situation'
    entity_id uuid NOT NULL,
    user_id uuid NOT NULL REFERENCES auth.users(id),
    change_type text NOT NULL, -- 'create', 'update', 'publish', 'archive'
    snapshot jsonb NOT NULL,
    summary text,
    created_at timestamptz NOT NULL DEFAULT now()
);
-- Grants & RLS for content_history
```

### Component Architecture
- `CMSAppShell`: Layout for admin routes.
- `ContentTree`: Nested list management with actions (Edit, Duplicate, Archive).
- `DraftBadge`: Visual indicator for content status.
- `ContextualEditor`: The side panel logic.

## Risks & Considerations
- **Student Progress**: All administrative changes will be implemented to preserve student completion history using stable IDs.
- **Performance**: History snapshots for large modules will be managed carefully to avoid excessive database growth.
- **Access Control**: Strict `isSuperAdmin` checks at both route and API levels.
