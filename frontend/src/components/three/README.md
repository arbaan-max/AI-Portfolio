# DeviceScene

A transparent WebGL product shot for the hero: an open aluminium laptop and two titanium phones showing real
screenshots, floating over soft contact shadows. Everything is modelled and lit procedurally (no downloaded
models, HDRIs or textures); the canvas background is fully transparent, so it can sit in front of oversized
display type. Vanilla three.js inside a React component; no react-three-fiber.

```tsx
import { lazy, Suspense } from 'react';

const DeviceScene = lazy(() => import('./components/three/DeviceScene'));

<Suspense fallback={null}>
  <DeviceScene
    className="absolute inset-0"
    phoneScreens={['/apps/tingting-2.webp', '/apps/growon-student-1.webp', '/apps/tekrio-store-1.webp']}
    laptopScreens={['/projects/laptop/choicemeal.webp', '/projects/laptop/orvia.webp']}
    paused={motionPaused}
    onReady={() => setSceneReady(true)}
    onLost={() => setSceneReady(false)}
  />
</Suspense>
```

## What makes it read as a photograph

- **Geometry:** the laptop base, lid and phone bodies are machined slabs (`geometry.ts`) with analytic normals:
  rounded edges that carry a clean highlight and dead-flat faces. 78 keycaps in one `InstancedMesh`, a black
  keyboard well, speaker grilles, a glass trackpad, a hinge barrel and a camera in a thin bezel. Phones get
  flat-sided frames with antenna bands, side buttons, a dynamic island and cover glass.
- **Materials:** `MeshPhysicalMaterial` throughout: bead-blasted anodised aluminium (metalness 1, a fine
  roughness grain and baked occlusion on the deck), brushed titanium frames (anisotropy along the frame,
  light clearcoat), glossy black bezels (clearcoat). Screens stay true colour (`toneMapped: false`) under a
  clear glass layer that adds only its environment reflections.
- **Light:** a procedural photo studio prefiltered through PMREM: dark ceiling, warm horizon, cream floor
  bounce, an overhead softbox, a sweep behind the set (the sheen on the deck), a warm key box, two tall strip
  lights for long streaks on edges, and soft fills behind the camera that show up in the glass. A warm key
  and a cool rim directional light add glints. Khronos PBR Neutral tone mapping keeps metals from washing
  out (AgX and ACES were tried and both greyed the screens and deck).
- **Shadows:** baked: a layered contact shadow under the laptop (contact line, occlusion, penumbra), soft
  shadows under the floating phones, occlusion along the hinge. No shadow maps and no post-processing.
- **Lens:** a 20° field of view, so perspective stays as flat as a product photograph.

## Props

| Prop | Type | Notes |
|------|------|-------|
| `phoneScreens` | `string[]` | 9:16 screenshots, at least one. The front phone starts on the first, the back phone halfway down the list; each steps on every ~4 s with a crossfade and they never show the same shot (with three or more). |
| `laptopScreens` | `string[]` | 16:10 shots (1280×800 is exact), at least one; other shapes are cropped to fill, top-aligned. With two or more it steps every ~5 s, offset from the phones. |
| `className` | `string?` | Sizes and places the host `div`; the canvas fills it. The host has `contain: strict`, so it needs a real size (`absolute inset-0`, `h-[80vh] w-full`…): an auto-height host is 0 px tall. |
| `paused` | `boolean?` | Freezes the idle float, pointer tilt and screen stepping (WCAG 2.2.2). A crossfade in progress completes at once, one frame is drawn, then nothing renders until it is false. Changing it never rebuilds the scene. |
| `onReady` | `() => void` | Called after the first frame with the screenshots has rendered (right before the entrance), and again after a lost context returns. Not called if WebGL is unavailable, if a first screenshot fails, or while the host has no size. |
| `onLost` | `() => void` | Called when the GPU drops the WebGL context; show the fallback until `onReady` fires again. |

Named export `supportsWebGL(): boolean` — true when a hardware-accelerated WebGL 2 context is available
(three r163+ needs WebGL 2; software renderers are treated as unsupported). Use it to pick a static fallback
before mounting. When it is false the component renders `null`.

## Behaviour

- **Entrance:** devices rise 0.4 units, scale and fade in over 1.2 s (`--ease-soft`), staggered; the lid
  opens from 64° to 106° while they rise.
- **Idle:** slow float and a degree or two of drift.
- **Pointer** (fine pointers only): the group turns up to 6° toward the cursor, eased.
- **Scroll:** progress is 0 with the host's top at the viewport top and 1 one viewport height later. The lid
  opens further and the laptop turns in, the front phone rises and turns to camera, the back phone sinks
  away (parallax).
- **Layout:** two compositions (wide, tall) blended by the host's aspect; the camera is refitted on every
  resize so the devices, at every pointer-tilt extreme, stay inside the frame.
- **Reduced motion:** one still frame in the rest pose, no loop, no pointer or scroll motion. Switching the
  OS setting live is handled.

## Performance

- three.js plus this component is ~542 kB minified / ~141 kB gzip. Always load it with `React.lazy` so it is
  a separate chunk (Vite notes that chunk is over 500 kB; raise `build.chunkSizeWarningLimit` if it bothers you).
- 26 draw calls a frame (27–29 during crossfades). Pixel ratio capped at 1.6. The loop stops when the host is
  off-screen, the tab is hidden, motion is reduced or `paused` is set. Shaders compile with `compileAsync`.
- Laptop shots load lazily: the first before the entrance, then each next one is fetched, decoded and
  uploaded (with mipmaps) one turn ahead. With more than three, only the shot on screen and the next stay on
  the GPU (about 11 MB for 1280×800); the rest keep only their decoded image. Phone shots all stay resident.
- Everything (renderer, geometries, materials, textures, PMREM target, listeners, observers, the animation
  frame and the WebGL context itself) is released on unmount; React StrictMode double mounts are safe.

## Files

| File | What |
|------|------|
| `DeviceScene.tsx` | React wrapper: support check, host element, lifecycle, `paused` |
| `stage.ts` | Renderer, studio environment, lights, camera framing, loop, motion, loading, disposal |
| `devices.ts` | Laptop and phone models, keyboard layout, screen and glass planes |
| `geometry.ts` | `roundedSlabGeometry()`: the machined slab used for the bodies and keycaps |
| `textures.ts` | Canvas-drawn contact shadows, deck occlusion and roughness, antenna bands |
| `webgl.ts` | `supportsWebGL()` |
