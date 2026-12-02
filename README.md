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

- Choose **Needle** (70 salvage), **Cinder** (115), or **Wisp** (90), then click a numbered build site.
- Send each wave when ready. Build and upgrade during combat, too.
- Click an installed tower for two upgrade tiers or a 70% reclaim refund.
- Needle delivers fast single-target fire; Cinder deals splash damage; Wisp slows groups by 52%. Mix roles and cover multiple bends.
- Defeated creatures yield salvage. Cleared waves grant `45 + 10 × wave` extra salvage. Every escaped creature costs one of your 20 integrity.
- Survive all six waves to win. Zero integrity loses. **Defend again** resets the entire game; **Restart** asks for confirmation during an active campaign.
- Keys **1 / 2 / 3** select towers, **Escape** clears selection, **Space** pauses. The field manual provides keyboard-accessible site buttons. Touch controls and narrow screens are supported.
- Use **1× / 2×** to change speed. Switching tabs automatically pauses an active wave.

## Implementation

Vanilla JavaScript modules, HTML, and CSS; no runtime dependencies. The deterministic simulation lives in `src/game.js`, canvas artwork in `src/render.js`, and controls in `src/main.js`. Terrain is seeded and cached; the simulation uses bounded substeps. No generated or third-party game assets: all scenery, towers, and creatures are original self-contained canvas drawings.

This is a focused vertical slice, not a persistent campaign. No saves, audio, multiplayer, or server-side game state.
