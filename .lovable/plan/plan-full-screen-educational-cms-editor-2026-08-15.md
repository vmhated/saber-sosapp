# Plan: Full-Screen Educational CMS Editor

Transform the lesson editing experience from a drawer/panel to a professional, full-screen dedicated editor for S.O.S Saber.

## Technical Changes

### 1. Layout & Architecture
- **Bypass CMS Layout**: Modify the admin route structure so the lesson editor can occupy the full viewport without the standard admin sidebar/header.
- **Dedicated Editor View**: Implement a high-fidelity editor layout in `src/routes/_authenticated/admin/modules.$moduleId/lessons.$lessonId/edit.tsx`.
- **Fixed UI Elements**:
    - **Header**: Fixed at the top with breadcrumbs, status, "View as student", and "Publish" buttons.
    - **Footer**: Fixed at the bottom with "Discard", "Save Draft", "View as Student", and a prominent "Publish" button.
    - **Main Content**: Centralized column (max 1400px) for lesson content.
    - **Config Sidebar**: Sticky right column for lesson settings (Desktop).

### 2. Component Enhancements
- **Sectioned Content**: Break down the form into logical sections: Info, Text Content, Video (with large preview), Illustrations (gallery style), Practical Situations, and PDF.
- **Interactive Previews**:
    - Enhanced YouTube validation with real-time iframe preview.
    - PDF preview/metadata card.
    - Illustration thumbnails with management actions.
- **Smart Feedback**:
    - Visual indicators for unsaved changes ("Alterações não salvas" vs "Todas as alterações salvas").
    - Confirmation dialog when leaving with unsaved changes.

### 3. Navigation & Flow
- **"View as Student"**: Implement a mode that navigates to the actual lesson route with an "Admin Preview" banner.
- **Breadcrumbs**: Clear navigation: "CMS Educacional / Module Title / Lesson Title".
- **Responsive Adaptations**: Single-column stack for mobile, settings moved below content.

## User Interface Details
- **Palette**: Maintain #E53935 (SOS Red) for primary actions.
- **Typography**: Clear hierarchy, bold labels.
- **Feedback**: Professional, clean transitions and status badges.

## Verification Plan
- **Route Access**: Verify that `/admin/modules/:moduleId/lessons/:lessonId/edit` loads the full-screen view.
- **Validation**: Test YouTube URL validation and preview update.
- **Persistence**: Ensure "Save Draft" and "Publish" update the database and reflect saved status.
- **Responsive**: Check layout on mobile viewports (stacking behavior).
