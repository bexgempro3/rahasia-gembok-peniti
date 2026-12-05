# STYLE.md — Stylized 3D Studio Cutaway Explainer

> Reusable, story-agnostic aesthetic guide for high-contrast 3D mechanical and scientific cutaway shorts (9:16 portrait or 16:9 widescreen).

## 1. Medium & Render Technique
- **Primary Renderer:** Vanilla Three.js (WebGL2) inside a single persistent `THREE.WebGLRenderer` (`antialias: true`, `ACESFilmicToneMapping`, `toneMappingExposure: 1.12`, `SRGBColorSpace`).
- **Hybrid 2D Overlay:** Transparent full-resolution HTML5 Canvas 2D stacked directly over the WebGL2 canvas for kinetic word-highlight subtitles, precision callout lines, torque arrows, and technical annotations.
- **Environment Reflections:** Procedural studio softbox environment generated once at init via `THREE.PMREMGenerator` (overhead dual softbox strips, cool cyan fill panel left, warm amber bounce right) to give metallic surfaces crisp, legible specular roll-off.
- **Procedural Surface Maps:** Seeded offscreen `<canvas>` textures baked once at init—brushed directional grain, fine machined cross-section hatching, and micro-roughness variation—eliminating flat plastic shading.

## 2. Color Palette & Value Roles
| Role | Hex | Usage |
| :--- | :--- | :--- |
| Studio Slate Deep | `#0F131C` | Outer cyclorama & background shadow depth |
| Studio Slate Mid | `#1B2232` | Radial backdrop center lift behind hero silhouettes |
| Studio Plinth Matte | `#141923` | Grounding surface with subtle soft contact shadow |
| Warm Brushed Brass | `#D9A441` | Primary machined alloy body (high metalness, low-mid roughness) |
| Machined Cutaway Gold | `#EBC26B` | Cross-section sliced interior faces for bright internal readability |
| Gunmetal Steel | `#4B5568` | Structural steel hardware, housings, and matte tool handles |
| Polished Chrome | `#DCE4F0` | High-gloss movable steel rods, springs, and tool tips |
| Primary Coded Accent (Cyan) | `#29B6F6` | Anodized moving element group A (clear visual separation) |
| Secondary Coded Accent (Coral) | `#FF5252` | Anodized obstructing/blocking element group B |
| Tension / Friction Accent (Amber) | `#FFB300` | Active contact force, torque vectors, and binding highlights |
| Alignment / Release Accent (Emerald) | `#22E58B` | Alignment threshold, mechanical lock-in pulses, success states |
| Caption Primary / Pop | `#FFFFFF` / `#FFD600` | Bold white caption text with electric-yellow active word pop |

## 3. Lighting, Contrast & Post-FX
- **Three-Point Studio Product Rig:**
  1. **Overhead Key Light (`#FFF8EE`, intensity `2.6`):** Soft top-front directional light casting tight PCF shadows (`2048x2048`, `bias = -0.0004`, `normalBias = 0.025`).
  2. **Cool Rim Light (`#7CC8FF`, intensity `1.8`):** Rear-left edge separation carving metallic silhouettes cleanly off the dark slate backdrop.
  3. **Warm Under-Fill (`#5A4326`, intensity `0.7`):** Subtle bounce from below so machined chambers never crush to unreadable black.
- **Atmospheric Discipline:** Subtle drifting micro-dust motes lit by the overhead key beam; crisp studio depth without muddy fog, heavy vignette, or bitrate-bloating film grain.

## 4. Surface, Material & Line Craft
- **Layered Silhouettes:** Every hero assembly is composed of chamfered extrusions, lathed cylinders with bevels, true helical `TubeGeometry` springs, and recessed fasteners—never bare primitive cylinders.
- **Physical Cutaway Clarity:** Sliced housings expose crisp flat machined walls with subtle darker cavity recess shadows so moving internal components pop instantly.
- **Exact Mechanical Pivots:** Every rotating cylinder, lever, spring coil, and sliding element is nested under its physical hinge/axis so contact never drifts or clips.

## 5. Typography & Subtitle Styling
- **Font Family:** Self-hosted bold geometric sans-serif (`Montserrat ExtraBold`) for kinetic captions and titles; `JetBrains Mono Bold` for numeric/metric micro-callouts (`0.05 mm`, `90°`).
- **Caption Safe Zone (9:16 Portrait):** Centered horizontally, anchored at `y = 77%–84%` height (below the hero mechanical focal zone at `y = 18%–68%`), max 3–5 words per line, thick dark outline (`#0A0D14`) + soft drop shadow, with active spoken word scaling subtly (`1.08x`) in `#FFD600`.
- **Callouts:** Thin crisp `2px` hairline leaders with small circular anchor dots and semi-transparent pill badges (`rgba(15, 19, 28, 0.82)`).

## 6. Acoustic & Reverb Aesthetic
- **Macro Studio Foley:** Ultra-close, tactile, ASMR-crisp mechanical acoustics—fast metallic attack transients (`1–5 ms`), resonant brass/steel modal rings, tight spring twangs, and crisp air-whoosh accents on camera moves.
- **Space:** Tight studio booth convolution reverb (`size = 0.22`, `mix = 0.14`, `damp = 0.65`) so every mechanical click feels inches from the microphone.
- **Ambience Bed:** Subtle modern technical room tone + quiet rhythmic low-pass studio pulse, cleanly ducked (`amount = 0.52`) beneath energetic, clear voiceover narration.
