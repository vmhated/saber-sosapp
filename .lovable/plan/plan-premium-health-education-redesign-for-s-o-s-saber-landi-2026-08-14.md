# Plan: Premium Health-Education Redesign for S.O.S Saber Landing Page

Redesign the landing page `src/routes/index.tsx`) and global styles

`src/styles.css`) to create a premium, trustworthy and modern

health-education experience.

The visual direction should combine:

- contemporary health-tech;

- premium editorial design;

- clean educational interfaces;

- subtle motion;

- strong typography;

- generous whitespace;

- controlled use of the S.O.S Saber red (#E53935).

Do NOT turn the interface into a generic SaaS/AI landing page.

## Design Principles

1. Clarity over decoration.

2. Educational credibility over visual effects.

3. Strong visual hierarchy.

4. Red is an accent, not the dominant background color.

5. Use whitespace and typography as primary design tools.

6. Avoid excessive glassmorphism, gradients, blur and animations.

7. Every visual component must have a functional or informational purpose.

## Global Styles

- Establish a consistent typography system.

- Establish an 8px-based spacing scale with reasonable exceptions.

- Refine card radius, borders and shadows.

- Use subtle shadows instead of heavy effects.

- Create restrained glass effects only where useful.

- Add subtle ambient background elements.

- Define consistent hover/focus/active states.

- Respect `prefers-reduced-motion`.

- Maintain WCAG-conscious contrast.

## Header

- Sticky navigation.

- Clean white background.

- Subtle backdrop blur only when appropriate.

- Clear navigation hierarchy.

- Prominent but integrated "🚨 Central de Emergência" action.

- Responsive mobile navigation.

## Hero

Create a strong educational proposition.

Headline direction:

"Você saberia o que fazer?"

Supporting copy should communicate that S.O.S Saber teaches

first aid through structured lessons, practical situations,

visual explanations and assessments.

Primary CTA:

"Começar a aprender"

Secondary CTA:

"Explorar módulos"

Include a consistent S.O.S Saber 3D medical editorial illustration

as the main visual element.

## How It Works

Create a clear 5-step learning journey:

01 — Aprenda

02 — Assista

03 — Pratique

04 — Avalie

05 — Conclua

Use concise descriptions and strong visual hierarchy.

## Learning Modules

Show the learning structure using a refined step-based layout.

Example:

01 — Conceitos iniciais

02 — Avaliação inicial

03 — RCP

04 — Engasgo

05 — Hemorragias

The section should communicate progressive learning.

## Features

Use a purposeful Bento Grid.

Cards should represent actual S.O.S Saber capabilities:

- 📚 Structured learning modules

- 🎬 Video lessons

- 🖼️ Visual situations

- 📄 Study materials

- 🎯 Contextualized assessments

- 🏆 Certificates

- 📊 Progress tracking

- 🚨 Emergency Center

Do not use different card sizes merely for decoration.

## Emergency Center

Create a dedicated high-visibility section.

Explain that users can:

- access emergency numbers;

- call SAMU 192;

- call Police 190;

- call Fire Department 193;

- find nearby healthcare services;

- use their current location or reference city.

Keep the section visually distinct but consistent with the rest of the platform.

## Illustration System

All illustrations must follow one consistent visual language:

- stylized 3D medical editorial;

- semi-realistic;

- professional;

- anatomically coherent;

- rounded forms;

- matte materials;

- soft studio lighting;

- predominantly white/neutral palette;

- #E53935 used as a controlled accent;

- no gore;

- no text inside generated illustrations.

## Final CTA

Create a strong but clean final CTA.

Example direction:

"Prepare-se para saber como agir."

Primary CTA:

"Começar agora"

Avoid overly aggressive gradients or oversized visual effects.

## Motion

Use restrained motion:

- subtle fade/translate;

- hover feedback;

- micro-interactions;

- smooth transitions;

- progressive reveal where useful.

Do NOT animate every element.

Avoid excessive parallax, bouncing, scaling or continuous motion.

Support `prefers-reduced-motion`.

## Responsive Design

Design mobile-first.

Mobile must preserve:

- clear hierarchy;

- accessible CTAs;

- emergency access;

- readable typography;

- usable cards;

- properly scaled illustrations;

- no horizontal overflow.

Bento layouts should gracefully collapse into a vertical layout.

## Accessibility

Ensure:

- sufficient color contrast;

- visible keyboard focus;

- semantic HTML;

- accessible buttons;

- descriptive alt text;

- adequate touch targets;

- screen-reader-friendly navigation;

- color is never the only indicator of state.

## Technical Constraints

- Modify only the landing page and global styling where possible.

- Reuse existing components and design tokens.

- Do not introduce heavy dependencies.

- Use existing Tailwind/CSS capabilities.

- Avoid unnecessary JavaScript for visual effects.

- Preserve all existing functionality.

- Do not modify authentication, modules, dashboards or certificates unless strictly required by the landing-page redesign.