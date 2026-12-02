# The Genesis Portal

The homepage introduces AI STUDIO OWL through a static HTML composition enhanced with optional 3D. The calls to action and links are available as soon as the page renders. The trailer remains accessible from the primary navigation, and its section links to the comic.

## Scene lifecycle

- The portal starts when it is visible and the browser has a suitable motion and network budget. Save-Data, slow network hints, hardware with at most two reported cores or 2 GB, and reduced motion keep the static artwork and links.
- The first eligible visit attempts the emblem sequence. It releases the emblem before fetching Orion and keeps a session flag so later visits can open directly on Orion.
- Both stages share the existing collection's lazy model-viewer module and renderer. The portal caps its canvas density independently and reduces particles when the frame sample slows down.
- Off-screen, hidden-tab, and NFT viewer transitions abort in-flight model transfers. A model already handed to the decoder is hidden while decoding settles and then disconnected. Each model's object URL is revoked when released.
- Neon and Desert use separate small RGBE environment maps. Theme changes update the environment of the existing element. Orion plays an idle clip only when the official GLB provides one.
- The fallback uses the existing transparent Orion artwork and owl badge. The original emblem stays outside the site repository and all eight Genesis models remain as delivered.

## Emblem derivative

The source was 68,650,276 bytes with 1,984,114 triangles. The deployed derivative contains 33,720 triangles and 23,819 vertices in 1,430,020 bytes. Its SHA-256 is `cc8d7699bc37254a9afab21e1832617409d1559da90b21956add6ee4e42d9590`. The original SHA-256 remained `1df3b01299595becae8d0c59271c2ab352a03de99720afa553b533b84177d59a`.

The offline pipeline used glTF Transform 4.5.1, meshoptimizer 1.3.0 and Sharp 0.35.6. It welded shared vertices, simplified with ratio 0.017 and error 0.035, pruned unused data and encoded the three textures as WebP at up to 1024 × 1024 with quality 90. These tools are outside the site's dependency tree.
