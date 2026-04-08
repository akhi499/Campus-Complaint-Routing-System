# Design System Specification: The Academic Curator

## 1. Overview & Creative North Star
**Creative North Star: "The Academic Curator"**
This design system moves away from the sterile, "template-heavy" look of traditional administrative software. Instead, it adopts an editorial approach—combining the authority of a prestigious university publication with the fluid efficiency of a high-end digital workplace. 

The aesthetic is driven by **intentional asymmetry** and **tonal depth**. Rather than boxing information into rigid grids with heavy outlines, we use sophisticated layering and "white space as a component" to guide the administrator’s eye. The goal is to make high-density data feel breathable, premium, and calm.

---

## 2. Colors & Surface Philosophy
The palette is a sophisticated interplay of deep academic blues (`primary`) and a versatile range of architectural grays (`surface` tiers).

### The "No-Line" Rule
**Explicit Instruction:** Designers are prohibited from using 1px solid borders to section content. Boundaries must be defined solely through background color shifts or subtle tonal transitions.
*   **Implementation:** Use a `surface-container-low` section sitting directly on a `surface` background to denote a sidebar or a secondary content area.

### Surface Hierarchy & Nesting
Treat the UI as a series of physical layers—like stacked sheets of fine vellum. 
*   **Base:** `surface` (#f8f9fa)
*   **Sectioning:** `surface-container-low` (#f1f4f6)
*   **Primary Interaction Cards:** `surface-container-lowest` (#ffffff) for maximum "pop" and perceived elevation.
*   **Active/Nesting:** Use `surface-container-high` (#e2e9ec) for nested elements like internal data tables or search bars within a card.

### The "Glass & Gradient" Rule
To elevate the "Professional Campus" feel, use **Glassmorphism** for floating elements (e.g., navigation bars, floating action buttons). 
*   **Specs:** Semi-transparent `surface` tokens (approx 80% opacity) with a `24px` backdrop-blur. 
*   **Signature Textures:** For primary CTAs or Dashboard Heros, use a subtle linear gradient transitioning from `primary` (#1353d8) at 0% to `primary_dim` (#0047c5) at 100%. This provides a visual "soul" that flat colors lack.

---

## 3. Typography: The Editorial Voice
We use a dual-font strategy to balance institutional authority with modern readability.

*   **Display & Headlines (Manrope):** This geometric sans-serif provides a "structured" feel. Use `display-md` (2.75rem) for main dashboard greetings to create a bold, editorial entry point.
*   **Body & Titles (Inter):** Chosen for its exceptional legibility in data-heavy environments. 
    *   **Hierarchy Tip:** Use `title-lg` (1.375rem) for card headers in `on_surface` (#2b3437). 
    *   **Labels:** `label-md` (0.75rem) should be used for status indicators, always in uppercase with `0.05em` letter spacing to feel intentional and "curated."

---

## 4. Elevation & Depth
Depth is achieved through **Tonal Layering** rather than structural lines.

*   **The Layering Principle:** Place a `surface-container-lowest` card on top of a `surface-container-low` background. The contrast between #ffffff and #f1f4f6 is enough to define the boundary without a border.
*   **Ambient Shadows:** If a floating effect is required (e.g., a dropdown or modal), use an ultra-diffused shadow:
    *   `Box-shadow: 0 12px 32px -4px rgba(43, 52, 55, 0.08);`
    *   The shadow color is a tinted version of `on_surface` to mimic natural light.
*   **The "Ghost Border" Fallback:** If accessibility requires a stroke (e.g., in high-contrast modes), use the `outline_variant` (#abb3b7) at **15% opacity**. Never use a 100% opaque border.

---

## 5. Components

### Status Indicators (High-End Badge System)
Instead of loud, solid blocks of color, use a "tonal-on-tonal" approach:
*   **Pending (Orange):** Background: `on_primary_container` (at 10% opacity) / Text: `#8a4b00` (custom tonal adjustment).
*   **In Progress (Blue):** Background: `primary_container` / Text: `on_primary_container`.
*   **Resolved (Green):** Background: `tertiary_container` / Text: `on_tertiary_container`.
*   **Rejected (Red):** Background: `error_container` / Text: `on_error_container`.

### Cards & Lists
*   **Forbidden:** 1px divider lines between list items. 
*   **Replacement:** Use `16px` of vertical white space or a subtle `surface-container-lowest` hover state to separate rows.
*   **Rounding:** All cards must use `xl` (0.75rem) rounding to soften the administrative feel.

### Buttons
*   **Primary:** `primary` background, `on_primary` text. `md` (0.375rem) rounding.
*   **Secondary:** `secondary_container` background, `on_secondary_container` text. 
*   **Interaction:** On hover, shift background to `primary_dim` and increase elevation by switching from Tonal Layering to an Ambient Shadow.

### Input Fields
*   **Style:** Filled style using `surface_container_high`. No bottom line.
*   **Focus:** Transition background to `surface_container_lowest` and apply a 2px "Ghost Border" using `primary` at 40% opacity.

---

## 6. Do's and Don'ts

### Do:
*   **Do** use asymmetrical padding. (e.g., a card with 32px top padding and 24px bottom padding feels more dynamic).
*   **Do** allow content to "bleed." A data table that extends to the edge of a container feels more modern than one trapped in a box.
*   **Do** use `on_surface_variant` (#586064) for secondary text to create a clear visual hierarchy against the primary headers.

### Don't:
*   **Don't** use pure black (#000000) for text. Always use `on_surface` (#2b3437) to maintain the premium, soft-admin look.
*   **Don't** use standard "drop shadows." If it looks like a 2010 web app, increase the blur and decrease the opacity.
*   **Don't** use lines to separate content. If the layout feels messy, increase the `spacing` scale rather than adding a border.