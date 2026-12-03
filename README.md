# Emberwatch

A browser-playable tower-defense prototype. Woodland fantasy meets frontier machinery: hold a pale forest road against six waves and keep a fortified hearth alight.

## Run

Requires Node.js 20 or newer. No packages to install.

```sh
npm start
```

Open **http://127.0.0.1:5173**. Set `PORT` to use another port. The development server binds to localhost.

```sh
npm test       # deterministic engine and full-campaign checks
npm run build # static deployable files in dist/
```

Deploy `dist/` to any static host, including GitHub Pages. All paths are relative, so repository subpaths work. The only optional network request is Google Fonts; system fonts work offline.

## Play

- Choose **Needle** (70 salvage), **Cinder** (115), **Wisp** (90), **Lichen** (105), **Stormglass** (120), or **Beacon** (125), then click a numbered build site.
- Send each wave when ready. Build and upgrade during combat, too.
- Click an installed tower to upgrade it. At level 2, choose one of two permanent level-3 doctrines; each branch changes the tower's combat role and tradeoffs. Reclaim a tower for 70% of its investment.
- Towers stay stationary. Needle delivers fast single-target fire; Cinder deals splash damage; Wisp slows enemies; Lichen steadily damages ground enemies in a small zone; Stormglass chains strikes between enemies; Beacon boosts nearby attack towers' fire rate. Mix roles and cover multiple bends.
- New enemy traits demand counterplay: Canopy Gliders fly over ground-only defenses; Aegis Bulwarks regenerate shields if not pressured; Moss Menders heal nearby creatures; Splitting Husks release two fast splinters when defeated.
- Defeated creatures yield salvage. Cleared waves grant `45 + 10 × wave` extra salvage. Every escaped creature costs one of your 20 integrity.
- Survive all six waves to win. Zero integrity loses. **Defend again** resets the entire game; **Restart** asks for confirmation during an active campaign.
- Keys **1–6** select towers, **Escape** clears selection, **Space** pauses. The field manual provides keyboard-accessible site buttons. Touch controls and narrow screens are supported.
- Use **1× / 2×** to change speed. Switching tabs automatically pauses an active wave.

## Implementation

Vanilla JavaScript modules, HTML, and CSS; no runtime dependencies. The deterministic simulation lives in `src/game.js`, canvas composition in `src/render.js`, asset loading in `src/artwork.js`, and controls in `src/main.js`. Terrain is cached at device resolution; the simulation uses bounded substeps.

### Artwork

The original forest background, all six illustrated defense towers and their three upgrade tiers, both level-3 doctrine sprites per tower, fortified hearth, trail texture, and eight creature sprites in `assets/` were created with Copilot image generation for this game. Sprite sheets were separated, trimmed, and exported as transparent PNGs; the background is a compressed WebP. No existing game/franchise or third-party game assets are used. The runtime needs no image-generation service or API key.

The road follows the simulation's exact curve and is filled with an image-generated, seamlessly tiled trail texture (`assets/trail.webp`) with a feathered edge, composited over the generated terrain. Empty build sites use an image-generated rooted stone foundation (`assets/foundation.png`) with moss, autumn leaves, and cyan inlays. Site numbers, hover highlights, range rings, health bars, projectiles, and hit feedback stay vector-sharp. Assets are decoded before play begins; a visible error and reload action appear if artwork cannot load. Tower selection cards show the base design; level-2 doctrine choices preview their generated level-3 sprite, which is also used on the battlefield and selected-tower details.

This is a focused vertical slice, not a persistent campaign. No saves, audio, multiplayer, or server-side game state.
