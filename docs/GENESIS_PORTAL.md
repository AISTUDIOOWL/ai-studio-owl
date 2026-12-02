# OWL Welcome and Aeon Hologram

The homepage spotlight retains all five slides and its existing controls. Slide 1 uses the approved OWL emblem. The Aeon hologram appears between the Aethelgard prologue and the character dossiers.

## Scene behavior

- The welcome emblem loads while its slide is active and in view. Switching slides hides the ready viewer and stops its rotation. Returning resumes the same model. Leaving the spotlight or opening the NFT viewer releases the welcome scene.
- Aeon loads when the viewport approaches the hologram. Automatic quality picks the lightweight model on touch or lower-capacity devices. The gear offers both models, a static view, glow, opacity, movement speed and individual controls for the scanner, qubit rain, float and rotation.
- The two scenes share the existing model-viewer renderer. Fetches can be cancelled, decode attempts have a 30-second deadline with one automatic retry, and closing a pending viewer gives it up to 1.5 seconds to settle. Cleanup removes the element and revokes its temporary URL.
- Reduced motion, data saving and unavailable WebGL keep a static image. The cyan tint, scanner, quantum platform and rain adapt the local Quantum Demo V2 and Aeon Hologram Demo for the site's existing renderer. The stage floats and rotates as one object, with the master model and wing geometry left intact.

## Verified assets

| File | Bytes | Triangles |
|---|---:|---:|
| `public/models/owl-emblem-web.glb` | 1,430,020 | 33,720 |
| `public/models/aeon-hologram-web.glb` | 2,026,868 | 25,672 |
| `public/models/aeon-hologram-lite.glb` | 860,704 | 10,852 |

The emblem retains SHA-256 `cc8d7699bc37254a9afab21e1832617409d1559da90b21956add6ee4e42d9590`. The 50,469,456-byte Aeon master retains SHA-256 `4d0e728ce410e697c6669692ab42ec266d4d78030450072fc1034efd28e68144` and stays outside the repository. The Aeon derivatives were produced offline with glTF Transform, meshoptimizer and Sharp, with WebP textures at up to 1536 px and 768 px respectively. No runtime dependency was added.
