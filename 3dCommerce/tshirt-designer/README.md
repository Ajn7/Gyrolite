# GYROLITe — Premium 3D Custom T‑Shirt Designer (Phase 1)

A browser‑based design engine that lets a visitor design a custom T‑shirt and
preview it live on a realistic, interactive 3D shirt — "Canva for a T‑shirt"
combined with a real‑time 3D product configurator.

This is **Phase 1**: the complete, reusable design engine. No backend, auth,
cart, checkout or orders — but the architecture is deliberately structured so
Supabase can be dropped in later without touching the editor.

## Tech stack

Next.js (App Router) · TypeScript · React · Tailwind CSS · Three.js ·
React Three Fiber · Drei · Fabric.js · Zustand · Lucide React.

## Getting started

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build
```

Routes:

- `/` — landing page with an auto‑rotating 3D shirt hero
- `/configurator` — the design tool (add `?id=<designId>` to reopen a saved design)
- `/designs` — locally saved designs (My Designs)

## Architecture

Four clearly separated systems, exactly as required:

```
2D Design Editor (Fabric.js)
        │
        ▼
Central Zustand Store  ──►  History / Persistence
        │
        ▼
Texture Bridge  ──►  Three.js CanvasTexture (per side)
        │
        ▼
3D Shirt Material (Decals on a GLB mesh)
```

Key modules under `src/features/configurator/`:

| Area | Files | Responsibility |
|------|-------|----------------|
| Types | `types/index.ts` | Serializable domain models (Product, DesignProject, DesignSide, LayerInfo). |
| Config | `config/products.ts`, `config/fonts.ts` | Product abstraction (model, colours, printable areas, decals, camera presets) + design fonts. |
| 2D engine | `canvas/FabricController.ts`, `canvas/DesignCanvas.tsx` | The single place that mutates Fabric objects. One canvas per side, both kept live. |
| Bridge | `engine/textureBridge.ts` | Owns a `CanvasTexture` per side; `markDirty()` flags a GPU re‑upload and requests one on‑demand frame. **No scene re‑creation, no GLB reload.** |
| 3D | `three/*` | `ShirtViewer` (Canvas), `ShirtModel` (GLB + recolour + front/back decals), `CameraController` (~500 ms eased transitions), `Lighting` (procedural env). |
| State | `store/designerStore.ts` | Zustand store: product, colour, active side/tool, selection, layers, history, dirty flag. |
| Engines | `engine/ExportEngine.ts`, `engine/sceneCapture.ts` | Clean front/back preview render capture. |
| Persistence | `services/DesignRepository.ts`, `services/LocalDesignRepository.ts` | Storage‑agnostic interface; localStorage impl today, Supabase later. |
| UI | `components/*`, `tools/*` | Header, tool rail, properties panel, view controls, mobile bar + the five tools. |

### The live 2D→3D pipeline (the critical proof)

Each side has a Fabric canvas at `768×960`. Its **lower canvas** element backs a
Three `CanvasTexture`. On every Fabric `after:render`, the bridge marks the
texture dirty and invalidates one R3F frame (the scene uses `frameloop="demand"`).
The texture is projected onto the shirt with a **Decal** placed over the chest
(front) and upper back. Changing artwork never reloads the model or rebuilds the
scene; old textures/materials are disposed to avoid leaks.

The print boundary is a **CSS overlay**, never drawn on the canvas pixels, so it
can never leak into the 3D texture or exports. Exports additionally discard the
active selection, so preview images have no handles or borders.

## Design decisions & notes

- **Never store only a PNG.** Save persists the full editable project (Fabric
  JSON per side + metadata + a preview thumbnail). Reopening restores every
  layer.
- **No hardcoded model.** `ShirtModel` finds the first mesh in the GLB and reads
  all placement from `ProductConfig`, so new garments can be added by adding a
  config entry.
- **Supabase‑ready.** The `DesignRepository` interface, serializable models, and
  "design without login" flow map directly onto the future `designs` /
  `design_assets` / `profiles` tables. Nothing in the editor imports storage.
- **Fonts** are loaded from Google Fonts with literal family names so Fabric can
  rasterize text with them; `ensureFontLoaded()` awaits the font before applying.
- The bundled `public/models/shirt.glb` is an open baked shirt model; decal and
  camera values in `products.ts` are tuned to its geometry.

## Implemented (Phase 1 scope)

Landing page · configurator layout (desktop + mobile) · realistic 3D viewer with
camera presets & smooth transitions · shirt colour customization · Fabric 2D
engine · printable area with constraints · image upload (drag/drop, validation,
one‑time downscale) · full text tool (8 fonts, styling, spacing) · contextual
properties panel · independent front/back design · real‑time texture sync ·
layers (reorder/hide/lock/rename/duplicate/delete) · undo/redo + keyboard
shortcuts · local save/restore · My Designs · clean front/back export · reset &
clear with confirmations.

## Deliberately out of scope (future phases)

Backend, auth, saved‑design sync, uploaded‑asset storage, multiple products,
sizes, quantities, cart, checkout, payments, orders, production print files.
Sleeve printing is architecturally supported (`leftSleeve` / `rightSleeve`) but
disabled.
