# GRIDBREAKERS v4.1.0
- Combat FX: cinematic letterbox + ULT banner, FOV punch on crit/ULT/boss intro, bolder crit damage numbers.
- Vibration on crit/ULT (toggle in Settings, only after user interaction).
- Settings: new Accessibility section (text size normal/large/XL, vibration, replay tutorial) and refreshed card styling.
- First-run tutorial (5 steps, localStorage `owl_tut_v410`).
- PWA: manifest + icons + mobile meta tags (no service worker).
- Menu micro-animations; reduced-motion respected.
Not included: per-Act music, painted textures, hit-stop, talent tree, missions, ranking.
- Own SVG icons for nav tabs (js/53-icons-v410.js), replacing emojis.
- Own SVG icons for the resource pills (diamonds, soul, gold, relics, keys, forge).
- Enemy AI (campaign stage >100 only): chance to focus the lowest-HP% ally, 20% at stage 101 rising to 50% cap (stages 1-100 unchanged).
- Daily missions (3 missions, claim rewards, resets at local midnight; button under the HUD, js/54-daily-v410.js; stored in S.daily).
- Fix: removed ignored flatShading option on prop Lambert material (console warning; rendering unchanged).
- Forge screen: banner + icon slot buttons (js/55-forge-v410.js); crafting logic untouched.
- Forge Fusion/Relics cards and all modals share the gold-border dark style.
- Premium VFX (js/56-vfx-premium-v410.js): heal = ground rings + light column + rising "+" glyphs; shield = hexagonal dome + hex floor glyph + ripple when it absorbs damage; upright additive light pillars replace the old camera-tilted flat beam sheets (all beams); starburst on crits/skills/ULTs; Lyra feathered wings replace the flat white panels. Disabled with prefers-reduced-motion; scaled by graphics quality.
- Orion: feathered golden wings + team heal glow; Kai: team heal glow; all old flat white panel rings (Lyra/Orion) hidden in favor of the new shield/heal visuals.
- Per-hero premium layers: Titan (heavy quake + embers), Vex (void vortex), Aeon (cyan burst + flash), Jax and Kira (crescent slash swipes).
- Achievements (7: wins/ULTs/crits milestones, gold rewards, toast) inside the daily-missions panel; stored in S.ach.
- Fixes from real-device screenshot: Characters tab keeps its SVG icon (nav re-render observer), FPS counter moved off the resource pills, shield hex effect lighter/less cluttered (no floor glyph, dome opacity .38).
- Fixes from phone screenshots: v4.1 texts (tutorial, settings, missions, achievements, forge banner) follow the device language (EN/PT); FPS counter moved to bottom-left above the nav; floating More button semi-transparent.
## v4.1.1 performance
- LOW/MEDIUM: fewer scenery props (js/57-perf-v411.js; ~20-30% fewer draw calls in headless count), no backdrop blur, premium VFX gated by quality and an active-effects cap, no FOV punch on LOW, settings observer made cheap.
- Hero talents (js/58-talents-v411.js): 1 point per 5 hero levels (max 12 at Lv60), 3 branches x 5 ranks (Offense +2% ATK/+0.3 crit, Vitality +2% HP/+1.5% DEF, Tempo +0.8% speed), respec for 300 gold x hero level. Button in the hero modal. Stored in S.tal.
- Boss mechanics, campaign stages >100 only (js/59-boss-v411.js): telegraphed Heavy Strike (red warning ring 1.4 s, undodgeable 3.2x hit, every ~9-11 s on the weakest ally), Barrier phase at 70% HP (Acts 2+, +12% max-HP shield), Frenzy at 25% HP (Acts 6+). Stages 1-100 unchanged. Balance not validated by real play.
## v4.1.2 boss balance
- Campaign bosses (every 10th stage) were barely stronger than a normal enemy (HP x1.3-1.75). New multipliers in OWL_CONFIG.difficulty.boss: hp [2.4, 0.25], atk [1.2, 0.06], def [1.1, 0.04] (about 2.3x HP and 1.1-1.3x ATK vs before). Boss HP is now roughly 2x longer to kill (headless: stage 10 boss 30s -> 67s with an ungeared Lv15 team).
- Telegraphed Heavy Strike now applies to every campaign boss (2.4x damage before stage 100, 3.2x after). The post-100 duplicate Barrier phase was removed (the older Phase II shield already exists).
- Knob: edit `boss` in js/00-config-v147.js to tune.
