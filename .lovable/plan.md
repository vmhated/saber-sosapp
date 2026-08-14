# Plan: Premium Design Redesign for S.O.S Saber Landing Page

Redesign the landing page (`src/routes/index.tsx`) and global styles (`src/styles.css`) to achieve a "Premium" aesthetic (Awwwards/Apple-like), focusing on sophistication, modern layout (Bento Grid), and fluid animations.

## Proposed Changes

### Global Styles (`src/styles.css`)
- Add glassmorphism utilities (`.glass-card`).
- Define high-end gradients and background mesh effects.
- Refine existing `soft-card` with better shadows.
- Add staggered animation classes using Tailwind/CSS.

### Landing Page (`src/routes/index.tsx`)
- **Header**: Make it sticky with a glass effect. Refine the "🚨 Emergência" button to be more integrated yet high-contrast.
- **Hero Section**:
    - Use a more impactful typographic hierarchy.
    - Add a subtle background glow/mesh.
    - Improve CTA button design with micro-interactions.
- **Formation Track (Sidebar-like)**:
    - Transform into a modern "Step" component with refined icons and numbers.
- **Features Section**:
    - Rebuild as a **Bento Grid** with varying card sizes and high-quality iconography.
    - Use glassmorphism and subtle border glows.
- **Final CTA**:
    - Make it a full-width, immersive section with a gradient background.
- **Animations**:
    - Add staggered entry animations for all major elements.

### Content Adjustments
- Refine copy for higher authority and clarity.
- Ensure all spacing follows a strict 8px grid system.

## Technical Details
- Use `backdrop-blur` for glass effects.
- Use `oklch` colors for better depth.
- Utilize standard Tailwind `animate-in` for simple entry animations.
- No new heavy libraries; focus on pure CSS and Tailwind v4 capabilities.
