# Performance Correction Plan — Scroll + Parallax

This plan addresses the perceived latency and delay in the Landing Page scroll and parallax effects, prioritizing responsiveness and performance while maintaining the premium visual identity.

## User Review Required

> [!IMPORTANT]
> - The smooth scrolling (Lenis) will be significantly tuned for immediate response.
> - Parallax effects will be simplified on mobile/tablet to ensure 60fps.
> - Background video transformations will be minimized to avoid GPU bottlenecks.

## Proposed Changes

### 1. Performance Audit & Optimization (Parallax Engine)
- **Lenis Tuning**: Reduce `duration` and `lerp` values to ensure the page responds immediately to user input. The current 1.2s duration contributes to the "floaty" feel.
- **GSAP Ticker Integration**: Ensure a single, optimized requestAnimationFrame loop connecting Lenis, GSAP, and ScrollTrigger.
- **Scrub Optimization**: Change `scrub: 0.5` to `scrub: true` or a lower value (e.g., `0.1`) for real-time response.

### 2. Hardware Acceleration & Layout Stability
- **GPU Transforms**: Replace all potential layout-triggering animations with `translate3d` and `opacity`.
- **Will-Change Management**: Apply `will-change: transform` only to the active parallax layers, not globally.
- **Video Background**: Remove parallax transforms from the large hero video if it's causing frame drops, or optimize its rendering layer.

### 3. Responsive Adaptability
- **Mobile Strategy**: Disable or drastically simplify parallax on touch devices where smooth scrolling is native and parallax often stutters.
- **Reduced Motion**: Strictly adhere to `prefers-reduced-motion` by killing all ScrollTrigger instances and Lenis when detected.

### 4. Code Cleanup & Isolation
- **Resource Management**: Ensure proper destruction of Lenis and ScrollTrigger instances on component unmount to prevent memory leaks and ghost listeners.
- **Scope**: Ensure these changes only affect `src/routes/index.tsx` and the shared `ParallaxScrolling` component.

## Technical Details

### ParallaxScrolling Optimization (`src/components/ui/parallax-scrolling.tsx`)
- Update Lenis config:
  ```typescript
  duration: 0.8, // Reduced from 1.2
  lerp: 0.1,    // More immediate response
  smoothWheel: true,
  syncTouch: true
  ```
- Change `scrub` in GSAP context to `true` for 1:1 scroll tracking.
- Add `will-change: transform` to `ParallaxLayer`.

### Hero Section Optimization (`src/routes/index.tsx`)
- Verify if the `video` tag in the hero is being animated by ScrollTrigger. If so, limit its complexity or move it to a non-parallax layer if performance degrades.
- Consolidate multiple `useEffect` hooks for GSAP into a single, well-managed initialization block if possible.
