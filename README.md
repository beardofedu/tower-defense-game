# Emberwatch

A browser-playable tower-defense game. Woodland fantasy meets frontier machinery: defend three battlefields through six waves, keep a fortified hearth alight, and develop your outpost between runs.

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

- Choose **Needle** (70 salvage), **Cinder** (115), **Wisp** (90), **Lichen** (105), **Stormglass** (120), or **Beacon** (125), then click a build site.
- Send each wave when ready. Build and upgrade during combat, too.
- Click an installed tower to upgrade it. At level 2, choose one of two permanent level-3 doctrines; each branch changes the tower's combat role and tradeoffs. Reclaim a tower for 70% of its investment.
- Towers stay stationary. Needle delivers fast single-target fire; Cinder deals splash damage; Wisp slows enemies; Lichen steadily damages ground enemies in a small zone; Stormglass chains strikes between enemies; Beacon boosts nearby attack towers' fire rate. Mix roles and cover multiple bends.
- New enemy traits demand counterplay: Canopy Gliders fly over ground-only defenses; Aegis Bulwarks regenerate shields if not pressured; Moss Menders heal nearby creatures; Splitting Husks release two fast splinters when defeated.
- Defeated creatures yield salvage. Cleared waves grant `45 + 10 × wave` extra salvage. Every escaped creature costs one of your 20 integrity.
- Survive all six waves to win. Zero integrity loses. **Defend again** resets the entire game; **Restart** asks for confirmation during an active campaign.
- Keys **1–6** select towers, **Escape** clears selection, **Space** pauses. The field manual provides keyboard-accessible site buttons. Touch controls and narrow screens are supported.
- Use **1× / 2×** to change speed. Switching tabs automatically pauses an active wave.
- Choose **Briar Hollow**, **Copper Switchback**, or **Moonfen Crossing** and a challenge, then use **Begin selected defense**. Each map has its own road and build sites. Changing an unfinished defense requires confirmation.
- **Scout intelligence** previews each wave's creature counts, traits, and counterplay. The final Hollow Elder summons three skitters at 65% health after a two-second warning; at 30% health it moves 40% faster. Defeating it during the warning cancels reinforcements.
- **Lean supplies** reduces starting and earned salvage by 25%. **Forest rush** makes enemies 25% faster. Either challenge awards 3 extra research on victory.

### Settings, audio and visuals

Open **Settings & workshop** to adjust separate background-music and sound-effects mixers, individual mutes, and master mute. Original procedural music has quiet planning, combat, and boss arrangements; all six towers have distinct synthesized sounds. Audio starts after an interaction, stays at normal tempo at 2× game speed, and suspends in hidden tabs. If your browser blocks it, use **Enable / retry audio**.

Choose **Painterly elemental**, **Crisp tactical**, or **Arcane spectacle** attack effects at any time. Each direction changes trails, impacts, lightning and field effects without changing combat. Cinder shells arc visually, Wisp leaves frost feedback, Lichen drifts spores, and Beacon links to supported towers. **Reduced effects** limits particles and ambient animation; the operating system's reduced-motion preference also enables this protection. Opening settings pauses the defense and closing it restores its previous pause state.

### Permanent progression

Finished runs bank **1 research per cleared wave**, **4 extra for victory**, and any challenge/achievement rewards. Restarting or reloading an unfinished run does not bank its progress. Spend research on three capped workshop upgrades: supply caches (+15 starting salvage per rank), hearth masonry (+1 integrity per rank), and weapon calibration (+3% attack damage per rank). Each has three ranks and increasing research costs. Bonuses apply to the next defense; existing level-2 upgrades and permanent level-3 doctrine choices within a run are unchanged.

Seven achievements track building towers, choosing doctrines, winning, defeating the Elder, perfect defenses, challenge wins, and victories on all maps. Rewards are granted once and include research, +10 starting salvage, +1 integrity, and two unlockable tower-model sets: **Gilded Vanguard** (Field specialist) and **Astral Sentinel** (Against the odds). Choose an unlocked set under Settings → Tower models.

### Unlockable tower models

Both sets ship with all six image-generated models in `assets/skins/`. Each set uses one model per tower, shown at every level and doctrine. Level pips and doctrine badges remain on top.

To replace or add models:

1. Generate six transparent PNGs per set, matching the existing tower art (painterly woodland-frontier style, three-quarter view, base at the bottom, roughly 512 px tall).
   - **Gilded Vanguard:** gold-forged metalwork, cream stone, crimson banners.
   - **Astral Sentinel:** dark slate, violet crystals, starlight glow.
2. Save each one as `assets/skins/<gilded|astral>/<needle|cinder|wisp|lichen|stormglass|beacon>.png`.
3. List the installed towers in `assets/skins/manifest.json`, for example `{ "gilded": ["needle", "cinder"], "astral": [] }`.

Models not listed, or that fail to load, use the original artwork with a gold or violet aura. The settings panel shows how many models in the selected set are installed. Missing models never block play.

Settings, research, ranks, and achievements are stored locally in this browser. There is no account sync or active-run save. Saves are coordinated between tabs using the Web Locks API, which requires a supporting browser and secure context. If storage or coordination is unavailable, the game warns and keeps changes in memory; settings provides retry-save and confirmed erase/reset actions.

## Implementation

Vanilla JavaScript modules, HTML, and CSS; no runtime dependencies. The deterministic simulation lives in `src/game.js`, map routes/challenges in `src/maps.js`, canvas composition in `src/render.js`, asset loading in `src/artwork.js`, and controls in `src/main.js`. `src/audio.js` uses Web Audio oscillators, independent gain buses, and a limiter; `src/profile.js` validates and persists settings/progression. Terrain is cached at device resolution and rebuilt on map changes; the simulation uses bounded substeps. Cosmetic rendering does not consume simulation randomness. Combat effects/events and overlapping audio voices are bounded.

### Artwork

The original forest background, all six illustrated defense towers and their three upgrade tiers, both level-3 doctrine sprites per tower, the Gilded Vanguard and Astral Sentinel tower models, fortified hearth, trail texture, and eight creature sprites in `assets/` were created with Copilot image generation for this game. Sprite sheets were separated, trimmed, and exported as transparent PNGs; the background is a compressed WebP. No existing game/franchise or third-party game assets are used. The runtime needs no image-generation service or API key.

Each road follows its simulation's exact curve and is filled with an image-generated, seamlessly tiled trail texture (`assets/trail.webp`) with a feathered edge, composited over the generated terrain. The additional maps reuse that terrain with distinct color treatments, road layouts, and build sites; they do not include newly generated backgrounds. Empty build sites use an image-generated rooted stone foundation (`assets/foundation.png`) with moss, autumn leaves, and cyan inlays. Hover highlights, range rings, health bars, projectiles, and hit feedback stay vector-sharp. Assets are decoded before play begins; a visible error and reload action appear if artwork cannot load. Tower selection cards show the base design; level-2 doctrine choices preview their generated level-3 sprite, which is also used on the battlefield and selected-tower details.

This is a local single-player campaign with persistent outpost progression, not multiplayer or a server-side game.
