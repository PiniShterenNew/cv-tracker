---
name: Premium AI Recruitment
colors:
  surface: '#f8faf6'
  surface-dim: '#d8dbd7'
  surface-bright: '#f8faf6'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f2f4f1'
  surface-container: '#eceeeb'
  surface-container-high: '#e7e9e5'
  surface-container-highest: '#e1e3e0'
  on-surface: '#191c1b'
  on-surface-variant: '#404944'
  inverse-surface: '#2e312f'
  inverse-on-surface: '#eff1ee'
  outline: '#707974'
  outline-variant: '#bfc9c3'
  surface-tint: '#2b6954'
  primary: '#003527'
  on-primary: '#ffffff'
  primary-container: '#064e3b'
  on-primary-container: '#80bea6'
  inverse-primary: '#95d3ba'
  secondary: '#006c49'
  on-secondary: '#ffffff'
  secondary-container: '#6cf8bb'
  on-secondary-container: '#00714d'
  tertiary: '#4f1f19'
  on-tertiary: '#ffffff'
  tertiary-container: '#6b342d'
  on-tertiary-container: '#ea9e93'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#b0f0d6'
  primary-fixed-dim: '#95d3ba'
  on-primary-fixed: '#002117'
  on-primary-fixed-variant: '#0b513d'
  secondary-fixed: '#6ffbbe'
  secondary-fixed-dim: '#4edea3'
  on-secondary-fixed: '#002113'
  on-secondary-fixed-variant: '#005236'
  tertiary-fixed: '#ffdad5'
  tertiary-fixed-dim: '#ffb4a9'
  on-tertiary-fixed: '#380d08'
  on-tertiary-fixed-variant: '#6e372f'
  background: '#f8faf6'
  on-background: '#191c1b'
  surface-variant: '#e1e3e0'
typography:
  display:
    fontFamily: Manrope
    fontSize: 48px
    fontWeight: '700'
    lineHeight: '1.2'
    letterSpacing: -0.02em
  h1:
    fontFamily: Manrope
    fontSize: 32px
    fontWeight: '600'
    lineHeight: '1.25'
    letterSpacing: -0.01em
  h1-mobile:
    fontFamily: Manrope
    fontSize: 24px
    fontWeight: '600'
    lineHeight: '1.3'
  h2:
    fontFamily: Manrope
    fontSize: 24px
    fontWeight: '600'
    lineHeight: '1.3'
  h3:
    fontFamily: Manrope
    fontSize: 18px
    fontWeight: '600'
    lineHeight: '1.4'
  body-lg:
    fontFamily: Hanken Grotesk
    fontSize: 18px
    fontWeight: '400'
    lineHeight: '1.6'
  body-md:
    fontFamily: Hanken Grotesk
    fontSize: 16px
    fontWeight: '400'
    lineHeight: '1.5'
  body-sm:
    fontFamily: Hanken Grotesk
    fontSize: 14px
    fontWeight: '400'
    lineHeight: '1.5'
  label-caps:
    fontFamily: Hanken Grotesk
    fontSize: 12px
    fontWeight: '600'
    lineHeight: '1'
    letterSpacing: 0.05em
  metadata:
    fontFamily: Hanken Grotesk
    fontSize: 12px
    fontWeight: '500'
    lineHeight: '1.4'
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  unit: 4px
  container-max: 1440px
  gutter: 24px
  margin-desktop: 40px
  margin-mobile: 16px
  stack-sm: 8px
  stack-md: 16px
  stack-lg: 32px
  section-padding: 64px
---

## Brand & Style

The design system is engineered to evoke feelings of institutional trust, technological precision, and effortless efficiency. Targeting HR executives and high-growth talent acquisition teams, the aesthetic leans into **Premium SaaS Minimalism** with a focus on high-information density presented through a "breathable" interface. 

The style utilizes a "Quiet Luxury" approach—avoiding loud gradients or aggressive shadows in favor of subtle glassmorphism, precise linework, and a disciplined color application. The emotional response should be one of "Expert Authority"—where the AI's power is balanced by a calm, reliable, and human-centric interface.

## Colors

The palette is anchored by **Deep Emerald Green**, representing the "Authority" tier of the brand. This is used for navigation, primary headers, and high-level status indicators. **Vibrant Mint** serves as the "Action" tier, reserved strictly for primary calls-to-action, success states, and interactive AI-driven highlights.

The neutral system uses a cool-toned foundation. Surfaces are kept at pure white to ensure maximum contrast with the Slate Grey typography, while the background uses a subtle blue-tinted white to reduce eye strain and provide a sophisticated canvas for elevated cards and modals.

## Typography

This design system uses a dual-font approach to balance character with readability. **Manrope** is used for headlines to provide a modern, geometric feel that implies technical sophistication. **Hanken Grotesk** is the workhorse for body and UI elements, chosen for its exceptional legibility in data-heavy views.

Hierarchy is established through weight and color rather than just size. Primary headlines use the Deep Emerald or Slate Grey, while secondary metadata uses Muted Grey. Tight letter spacing is applied to large displays for a premium editorial look, while UI labels use increased tracking for clarity at small sizes.

## Layout & Spacing

The design system follows a **Fixed-Fluid Hybrid Grid**. On desktop, content is contained within a 1440px max-width container using a 12-column system. Elements are encouraged to use generous white space to prevent "dashboard fatigue."

The spacing rhythm is based on a 4px baseline, but defaults to 8px increments (8, 16, 24, 32, 48, 64) for all layout gaps. Section padding should be substantial (64px+) to create a distinct "Premium" feel that prioritizes focus over density. On mobile, the grid collapses to 4 columns with 16px side margins.

## Elevation & Depth

Depth is achieved through **Tonal Elevation** and **Subtle Glassmorphism**.
- **Level 0 (Background):** #f8fafc.
- **Level 1 (Cards/Surface):** Pure white (#ffffff) with a 1px border of #e2e8f0. No shadow or an extremely faint 4px blur shadow.
- **Level 2 (Dropdowns/Hover):** Pure white with a 12px blur shadow, 4% opacity, tinted with #064e3b.
- **Level 3 (Modals/Overlays):** Semi-transparent white (90% opacity) with a 20px backdrop blur (glassmorphism) and a 1px white border.

Shadows must never be pitch black; they are always tinted with the primary emerald or blue-grey to maintain the "airy" feel.

## Shapes

The design system utilizes a **Rounded** shape language to soften the professional aesthetic and make the AI feel more approachable. 
- **Standard UI (Inputs, Buttons):** 12px (0.75rem).
- **Cards & Sections:** 16px (1rem).
- **Badges & Tags:** Full pill-shape.
- **Icon Containers:** 8px (0.5rem).

Interactive elements should transition their shape subtly on hover, such as a slight increase in shadow spread rather than a change in border-radius.

## Components

### Buttons
- **Primary:** Deep Emerald background, white text. No gradient. 12px radius.
- **Secondary:** Transparent background, Deep Emerald border (1px), Deep Emerald text.
- **Action/Success:** Vibrant Mint background, white text. Used for "Hire," "Approve," or "Submit."

### Input Fields
- White background, #e2e8f0 border. On focus, the border changes to #10b981 with a soft mint outer glow (2px spread).

### Cards
- Always use the 16px radius. Headers within cards should have a subtle 1px bottom border to separate metadata from the main content.

### Chips & Tags
- Used for candidate skills or status. These should use a "Soft Mint" (Mint at 10% opacity) with Mint text, or "Soft Grey" for neutral states.

### Iconography
- Outline style only. 1.5px stroke weight. Icons should be encased in a subtle 32x32px or 40x40px light grey square with an 8px radius.

### AI Indicators
- Elements generated or influenced by AI should feature a subtle "Mint" glow or a specific "AI Sparkle" outline icon to denote cutting-edge functionality.