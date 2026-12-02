# OWL Welcome & Aeon — The Holographic Genesis

The homepage spotlight retains all five slides and its existing controls. Slide 1 uses the approved OWL emblem. The Aeon hologram appears between the Aethelgard prologue and the character dossiers.

## Scene behavior

- The welcome emblem loads while its slide is active and in view. Switching slides hides the ready viewer and stops its rotation. Returning resumes the same model. Leaving the spotlight or opening the NFT viewer releases the welcome scene.
- Aeon loads when the viewport approaches the hologram. Automatic quality picks the lightweight model on touch or lower-capacity devices. The gear offers both models, a static view, glow, opacity, movement speed and individual controls for the scanner, qubit rain, float and rotation.
- The welcome emblem and collection use model-viewer. Aeon loads a separate renderer on demand and uses the same installed Three.js version. Only one of the homepage scenes runs at a time. Fetches are abortable and both homepage scenes use a 30-second decode deadline and one automatic retry. The emblem has a 1.5-second grace period when closed during decoding. Aeon removes its canvas and releases the WebGL context immediately, revokes temporary texture URLs, and disposes models that finish parsing after closure.
- Aeon ports the Quantum Demo V2 material shader using the existing model textures. Horizontal scanlines, cyan edge light and a moving scan band follow the armor in 3D. The full model floats and rotates as one object. Reduced motion, data saving or unavailable WebGL use the static image.
- The qubit rain keeps the 12 kets and expressions horizontal while translating them vertically. Lightweight quality lowers the number of glyphs and keeps the complete set.
- The dossier presents Aeon as the Supreme Architect and Orion as the Eternal Guardian and the protagonist of AI World Owl. The collection continues to use the original NFT metadata.

## Verified assets

| File | Bytes | Triangles |
|---|---:|---:|
| `public/models/owl-emblem-web.glb` | 1,430,020 | 33,720 |
| `public/models/aeon-hologram-web.glb` | 2,026,868 | 25,672 |
| `public/models/aeon-hologram-lite.glb` | 860,704 | 10,852 |

The emblem retains SHA-256 `cc8d7699bc37254a9afab21e1832617409d1559da90b21956add6ee4e42d9590`. The 50,469,456-byte Aeon master retains SHA-256 `4d0e728ce410e697c6669692ab42ec266d4d78030450072fc1034efd28e68144` and stays outside the repository. The Aeon derivatives were produced offline with glTF Transform, meshoptimizer and Sharp, with WebP textures at up to 1536 px and 768 px respectively. The shader declares the already installed Three.js 0.163.0 as a direct dependency.

## Post-audit checks

- TypeScript/Vite build, OWL_AI regression and all 120 Bomber tests passed locally.
- Chromium exercised an HTTP 503, an interrupted GLB transfer, a stalled texture decode, the single retry, a simulated hidden tab, and opening Orion in the collection. The Aeon renderer was removed and its WebGL context released in the stalled and closed states. The scene re-opened after the stalled decode was cleared.
- The local Quantum Demo V2 was run with the Aeon master for comparison with the prior CSS treatment. The renderer port uses the demo's model-space lighting and scan band.
