# PLAYBOOK.md — Rahasia Gembok Dibobol Pakai Peniti

## Logline
Di balik bodi kuningan gembok yang tampak kokoh, cacat produksi sekecil sehelai rambut memungkinkan sebatang peniti dan alat penahan tipis mendorong lima pin pegas satu per satu hingga seluruh pengunci lenyap dan belenggu baja melesat terbuka.

## Format & Specs
- **Resolution:** `720x1280` (9:16 Portrait / Vertical Shorts) @ `24 fps`
- **Language:** Bahasa Indonesia (energetic, curious Zack D. Films explainer cadence)
- **Target Duration:** ~38–44s (locked to `audio/subtitles.vtt` once generated)

## Signature Shot
**The Pin-by-Pin Shear Line Montage (Shot 5):** Macro 3D cutaway tracking right inside the brass keyway as the bent hairpin tip glides beneath each binding blue/red pin stack in true binding order (`#3 -> #1 -> #5 -> #2 -> #4`), compressing real helical steel springs until each split snaps flush against the glowing emerald Shear Line with a micro-rotation of the cylinder plug and crisp brass dust kick-up.

## Medium-Native Transition Grammar
- **Machined Laser Cutaway Slide (Shot 1 -> 2):** A cyan scan plane sweeps vertically across the brass body, smoothly detaching and gliding the front shell half off-screen toward camera-left to expose the active internal chambers.
- **Macro Rack-Push (Shot 2 -> 3 -> 4):** Smooth dolly-in lens transition (`42mm -> 65mm -> 95mm`) with subtle depth-shift into the cylinder gap, accompanied by crisp 2D vector caliper overlays snapping into view.
- **Snap-Focus Whip Tilt (Shot 5 -> 6):** As the final pin snaps emerald, camera pulls back and tilts up cleanly to frame the full padlock silhouette for the 90° cylinder rotation and explosive vertical shackle pop.

## Custom Asset & Material List (Shared by `src/` & `audio/mix.py`)
| Asset | 3D Geometry (`src/`) | Material / Visual | Acoustic Signature (`audio/mix.py`) |
| :--- | :--- | :--- | :--- |
| **Brass Padlock Body (Back + Detachable Front Shell)** | Beveled `ExtrudeGeometry` housing with milled internal pin chambers & plug bore | Warm Brushed Brass (`#D9A441`) exterior + Machined Gold (`#EBC26B`) cutaway face | Dense low-mid brass thud & metallic shell slide (`420Hz / 1180Hz / 2450Hz` modes) |
| **Hardened Steel Shackle** | `TubeGeometry` U-arch with recessed locking notch | Polished Chrome (`#DCE4F0`, metalness `0.95`, roughness `0.14`) | Heavy steel spring-snap + bright high-Q steel ring (`1850Hz / 3900Hz`) |
| **Cylinder Plug & Locking Cam/Pawl** | Lathed slotted cylinder + spring-loaded rear locking ball/pawl | Satin Brass + Dark Steel keyway channel | Smooth metal-on-metal micro-ratchet & final 90° turn glide |
| **5 Key Pins (Pin Bawah)** | Chamfered cone-tip cylinders of 5 distinct heights (Pin 1..5) | Anodized Electric Cyan (`#29B6F6`) | Crisp bright aluminum/brass tap (`2200–3400Hz`) |
| **5 Driver Pins (Pin Atas)** | Flat beveled upper cylinders | Anodized Signal Coral-Red (`#FF5252`) | Sharp high click snapping onto shear ledge (`2800–4800Hz` + micro metallic ping) |
| **5 Helical Steel Springs** | Dynamic vertex-updated helical `TubeGeometry` coils compressing with exact pin Y | Chrome Wire Steel (`#DCE4F0`) | Subtle tight coiled spring tension creak & rebound zing |
| **Tension Wrench (Alat Penahan)** | Bent L-shaped flat spring-steel bar with knurled grip | Gunmetal Steel (`#4B5568`) | Metallic insertion clink + subtle torque creak |
| **Hairpin / Peniti Pick** | Glossy black-coated bent steel wire with bare polished hook tip | Black Enamel + Chrome Tip | Light metallic scrape & deft pick-tap inside brass keyway |
| **Studio Plinth & Backdrop** | Dark slate cyclorama + subtle beveled plinth + floating dust motes | Matte Slate (`#0F131C`–`#1B2232`) | Subtle clean studio room tone + gentle rhythmic low pulse |

## Sound Design Map
- **Living Ambience:** Subtle modern technical studio bed (warm low-end hum + crisp airy room presence + gentle subtle mechanical clockwork tick-texture in background), ducked `-6 dB` (`amount=0.52`) under narration.
- **Hybrid Foley (Real CC0 + `dsp.py` Physical Modeling):**
  - Real CC0 metal clicks, lock mechanisms, metallic scrapes, and spring/latch snaps via `sfx.mjs` layered with `dsp.py` modal brass resonators and sub-weight punches.
  - Distinct pitch-scaled pin clicks (`Pin #3 -> #1 -> #5 -> #2 -> #4`, subtle ascending musical tension!) so the audience *feels* the lock unlocking.
- **Deliberate Silence Beat:** Brief `~0.35s` near-silent breath right before the final pin (#4) clicks into place, maximizing impact of the emerald Shear Line snap and shackle pop!

## Action Beat Sheet *(Locked to `audio/subtitles.vtt` + `NARR_OFFSET = 0.35s`, `DUR = 51.20s`)*
| Shot | Time (VTT + 0.35s) | Framing & Camera | Subject Action | World Reaction | Ambient Motion | Audio (`window.EV`) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **1. Hook** | `0.00–7.45s` | Medium-Hero 3/4 portrait (`42mm`), subtle rise | Closed brushed brass padlock rests on plinth; tension wrench enters (`3.2s`); bent hairpin enters (`4.5s`) and taps brass body twice (`4.95s`, `5.45s`) | Specular glint sweeps brass; faint vibration ripples padlock & dust | Drifting studio dust motes; slow glint light drift | `tool_whoosh`, `brass_tap` (x2) |
| **2. Cutaway Reveal** | `7.45–16.00s` | Front-3/4 cutaway (`48mm`), gentle push-in | Cyan laser scans down (`7.45–8.55s`); front brass shell detaches & glides off-left (`8.10–9.45s`), revealing 5 pin stacks + helical springs; blue key pins pulse (`12.1s`), red driver pins pulse (`13.6s`) | Cutaway interior catches key light; springs settle with staggered bounce; 2D callout pills lock onto blue & red pins | Micro-oscillation in springs; drifting backlit dust | `laser_slice`, `shell_slide`, `callout_pop` (x2) |
| **3. Jammed Shear Line** | `16.00–22.50s` | Close-up on 5 pin chambers (`64mm`) | Glowing dashed "GARIS BATAS" appears (`16.35s`); cylinder plug tries to rotate clockwise twice (`18.25s`, `19.75s`) and slams hard against protruding red driver pins | Red pins rattle & burst amber friction sparks at shear contact; brass plug recoils back | Grid shimmer; backlit dust motes | `line_reveal`, `jam_clunk` (x2) |
| **4. Microscopic Flaw & Torque** | `22.50–31.80s` | Macro lens (`90mm`) on Pin #3 gap | 2D caliper zooms to `0.05 mm` factory offset (`23.4s`); tension wrench slides into keyway (`25.1–25.85s`) & applies clockwise torque (`26.15s`); Pin #3 shifts and binds tight (`28.45s`); hairpin inserts (`31.05s`) | Pin #3 glows hot amber; plug micro-tilts `2.2°`; amber torque arc pulses around keyway | Dust drift; subtle tension tremor on Pin #3 | `callout_pop`, `wrench_insert`, `torque_creak`, `pin_bind`, `pick_insert` |
| **5. Pin-by-Pin Picking (Signature Shot)** | `31.80–43.20s` | Dynamic macro tracking across keyway (`72mm`) | Hairpin lifts binding Pin #3 (`33.3–36.05s`) -> ***KLIK!*** (`36.28s`, synced to VTT `"Klik!"`), trapping red driver pin on ledge; rapid rhythmic picks on Pin #1 (`39.60s`), Pin #5 (`40.95s`), Pin #2 (`42.20s`) | Real helical springs compress/rebound; emerald rings & brass spark bursts pop on each click; cylinder micro-rotates each click; blue key pins drop back down | Spring micro-rings; floating metallic motes; 5-dot pin status HUD | `pick_scrape` (x4), `pin_lift` (x4), `pin_click` (x4, ascending pitch) |
| **6. Final Pin & Shackle Pop (Climax)** | `43.20–51.20s` | Macro on Pin #4 -> pull-back & tilt-up to full padlock (`42mm`) | Hairpin lifts final Pin #4 (`43.0–44.15s`), brief `0.35s` dramatic hush -> ***FINAL KLIK!*** (`44.20s`); Shear Line blazes emerald; cylinder spins `90°` (`46.15–47.45s`); locking pawl retracts (`46.90s`); shackle springs up & swings open `38°` (`47.55s`) -> hero settle | All 5 springs ring; bright emerald & chrome spark burst; brass body rocks gently on plinth from spring recoil | Triumphant rim sweep; drifting dust motes | `pin_lift`, *(hush 43.8–44.15s)*, `final_click`, `cylinder_turn`, `pawl_retract`, `shackle_pop`, `shackle_ring` |
