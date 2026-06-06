---
name: Cyber-Flow Dashboard
colors:
  surface: '#0b1326'
  surface-dim: '#0b1326'
  surface-bright: '#31394d'
  surface-container-lowest: '#060e20'
  surface-container-low: '#131b2e'
  surface-container: '#171f33'
  surface-container-high: '#222a3d'
  surface-container-highest: '#2d3449'
  on-surface: '#dae2fd'
  on-surface-variant: '#bdc8d1'
  inverse-surface: '#dae2fd'
  inverse-on-surface: '#283044'
  outline: '#87929a'
  outline-variant: '#3e484f'
  surface-tint: '#7bd0ff'
  primary: '#8ed5ff'
  on-primary: '#00354a'
  primary-container: '#38bdf8'
  on-primary-container: '#004965'
  inverse-primary: '#00668a'
  secondary: '#ddb7ff'
  on-secondary: '#490080'
  secondary-container: '#6f00be'
  on-secondary-container: '#d6a9ff'
  tertiary: '#aadd51'
  on-tertiary: '#233600'
  tertiary-container: '#90c038'
  on-tertiary-container: '#324b00'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#c4e7ff'
  primary-fixed-dim: '#7bd0ff'
  on-primary-fixed: '#001e2c'
  on-primary-fixed-variant: '#004c69'
  secondary-fixed: '#f0dbff'
  secondary-fixed-dim: '#ddb7ff'
  on-secondary-fixed: '#2c0051'
  on-secondary-fixed-variant: '#6900b3'
  tertiary-fixed: '#bff365'
  tertiary-fixed-dim: '#a4d64c'
  on-tertiary-fixed: '#131f00'
  on-tertiary-fixed-variant: '#354e00'
  background: '#0b1326'
  on-background: '#dae2fd'
  surface-variant: '#2d3449'
typography:
  display-lg:
    fontFamily: Montserrat
    fontSize: 48px
    fontWeight: '800'
    lineHeight: '1.1'
    letterSpacing: -0.02em
  display-lg-mobile:
    fontFamily: Montserrat
    fontSize: 32px
    fontWeight: '800'
    lineHeight: '1.2'
  headline-md:
    fontFamily: Montserrat
    fontSize: 24px
    fontWeight: '700'
    lineHeight: '1.3'
  title-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '600'
    lineHeight: '1.5'
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: '1.6'
  code-sm:
    fontFamily: JetBrains Mono
    fontSize: 14px
    fontWeight: '400'
    lineHeight: '1.5'
  label-caps:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '700'
    lineHeight: '1'
    letterSpacing: 0.1em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  base: 8px
  xs: 4px
  sm: 12px
  md: 24px
  lg: 40px
  xl: 64px
  container-max: 1440px
  gutter: 24px
---

## Brand & Style
The design system is engineered for high-performance learning, blending the intensity of a pro-grade IDE with the dopamine-driven engagement of modern gaming interfaces. The target audience—software engineers—expects precision and technical clarity, but the "prep" process is often stressful. This design system mitigates that stress through an energetic, immersive environment.

The visual style is **Cyber-Glassmorphism**: a fusion of deep-space backgrounds and vibrant, luminous UI elements. By utilizing translucent layers, frosted glass textures, and neon accents, we create a sense of depth and hierarchy that feels futuristic and high-stakes. The emotional response is one of "flow state"—focused, energized, and technologically empowered.

## Colors
The palette is rooted in a "Deep Space" foundation to minimize eye strain during long coding sessions.

- **Primary (Electric Blue):** Used for primary actions, progress indicators, and active states. It represents logic and clarity.
- **Secondary (Neon Purple):** Used for "Level Up" moments, mock interview features, and gamified elements.
- **Tertiary (Cyber Lime):** Reserved for "Success" states, solved challenges, and high-priority metrics. It provides a sharp, high-energy contrast.
- **Neutral (Slate/Charcoal):** The structural backbone, used for backgrounds and containers to let the accent colors pop.
- **Surface Tints:** Use low-opacity versions of the primary and secondary colors for background glows and hover states to create a "charging" effect.

## Typography
Typography balances the technical nature of engineering with an editorial, bold flair. 

**Montserrat** is used for headings to provide a confident, geometric, and modern feel. For large display type, use "Extra Bold" or "Black" weights to anchor the page. **Inter** handles the heavy lifting for body copy and data, ensuring maximum readability during complex algorithm explanations. For code blocks and technical identifiers, a monospaced font like **JetBrains Mono** should be used to maintain the developer-centric aesthetic. Use high-contrast white (`#F8FAFC`) for primary text and a muted slate (`#94A3B8`) for secondary information.

## Layout & Spacing
The layout follows a **Fluid Grid** model with a 12-column structure for desktop. 

- **Desktop (1440px+):** 12 columns, 24px gutters, 64px side margins.
- **Tablet (768px-1024px):** 8 columns, 16px gutters, 32px side margins.
- **Mobile (<768px):** 4 columns, 16px gutters, 16px side margins.

The spacing rhythm is based on an 8px base unit. Use generous "Negative Space" around core dashboard widgets to prevent the glassmorphic effects from feeling cluttered. Content reflow should prioritize the code editor or primary learning material, pushing secondary metrics to a collapsible side drawer on smaller screens.

## Elevation & Depth
Depth is created through **Glassmorphism** rather than traditional shadows. 

1.  **Base Layer:** The deepest background (`#020617`) with subtle, large radial gradients of primary/secondary colors in the corners (15% opacity).
2.  **Surface Layer:** Semi-transparent cards (`rgba(30, 41, 59, 0.7)`) with a `backdrop-filter: blur(12px)`.
3.  **Edge Treatment:** 1px borders using a linear gradient (top-left to bottom-right) from `white/20%` to `white/5%`.
4.  **Active Elevation:** When a component is focused or hovered, it gains a "Neon Glow"—an outer shadow with 0 spread, 20px blur, and 40% opacity of the element's accent color (e.g., Electric Blue).

## Shapes
The shape language is ultra-modern and friendly, utilizing large corner radii to offset the technical "sharpness" of code.

- **Cards & Main Containers:** Use `rounded-2xl` (1.5rem) to establish a soft, premium feel.
- **Buttons & Inputs:** Use `rounded-xl` (1rem) for a chunky, tactile appearance.
- **Chips & Tags:** Use fully rounded pill shapes to distinguish them from actionable buttons.
- **Icons:** Use 3D-style icons with rounded edges and soft specular highlights to add a sense of playfulness and physical presence.

## Components
- **Primary Buttons:** High-contrast backgrounds (Electric Blue) with bold white text. On hover, apply a `box-shadow` glow and a slight scale-up (1.02x).
- **Glass Cards:** The standard container for practice challenges. Should include a 1px inner border to catch "light" and a deep blur to separate it from the background gradients.
- **Progress Rings:** Use Tertiary (Cyber Lime) for the stroke. The background path should be a dark, low-opacity version of the color to show the "remaining" path.
- **Input Fields:** Dark, recessed backgrounds with 1px semi-transparent borders. On focus, the border transitions to Primary Blue with a subtle outer glow.
- **Flashcards:** Use a "flip" animation with a heavy glass texture. The "front" uses Headline-MD typography for questions, while the "back" uses Body-MD for answers.
- **Activity Heatmap:** Similar to GitHub, but using the Secondary (Purple) to Tertiary (Lime) scale to indicate intensity of practice sessions.