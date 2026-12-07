# AI STUDIO OWL — Website

Official portal: https://aistudioowl.vercel.app/

Vite + TypeScript website. The games are independently hosted: https://ai-world-owl.vercel.app/ and https://owl-gridbreakers.vercel.app/. OWL_AI chat and Evolution Nexus remain integrated here; the independent lab is a separate private repository. Video series are in development; the official trailer remains available. No comics reader is shipped.

## Develop

```sh
npm ci
npm run test:owl-ai
npm run build
npm run dev
```

Preview before merging. Keep Vercel linked to the existing website project. No model weights or credentials in Git.

## Archived material

The complete pre-cleanup snapshot is retained on branch `archive/pre-website-cleanup-2026-12-07` (commit `6a7d3f0bbfc50880d8b056effece0d07dce30fbf`). It preserves old embedded games, game source, comic pages, obsolete holograms, previous generated builds and historical release PDFs. The independent game repositories are unchanged. The market-api and NFT source artwork are retained pending a separate audit of future integrations. Historical changelogs and documentation may refer to archived paths.

## Cleanup validation

618 obsolete files removed from this branch (97547752 bytes at the source tree). No history rewrite. Keep all eight collection GLBs, trailer, game banners, translations, wallet/token UI, both themes, OWL_AI endpoint and regression tests. Build and browser preview must pass before merge.
