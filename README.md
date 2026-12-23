# Pinball Knight

A comic cel-shaded arcade campaign: three worlds of hack-and-slash, Ball-Up roll, and pinball tables with slingshots, orbits, and multiball.

## Play

```bash
npm install
npm run dev
```

Open the local URL on desktop or a phone on the same network.

The production build uses relative asset paths, so the same `dist` folder can be hosted at a subpath such as GitHub Pages: `https://hullander28.github.io/pinball-knight/`.

## Controls

**On foot (desktop):** Arrows/WASD move, Space jump, Z/J slash, C/L shield bash, X/K/Down Ball-Up.

**Pinball (desktop):** A/Left and D/Right flippers, hold Space/Down to charge the plunger, Up/W/N or Right Shift to nudge. After launch, Space also nudges. Three rapid nudges tilt the table and lock the flippers until the ball drains. A skill-shot gate lights for 3.5 seconds after launch.

**Mobile:** on-screen pads. Pinball also accepts left/right screen-half taps.

On the title screen, choose an unlocked world with Left/Right, then start. World 1 is Sunlit Castle, World 2 is Lava Forge, and World 3 is Frozen Crypt.

Open **Controls** on the title screen, or the gear button during play, to resize and drag touch pads, swap hands, rebind keys, and mute music or sound effects. Those choices are saved in the browser.

The title screen also has **HIGH SCORES** and **ARMOR**. Clear worlds to unlock Gold Paladin, Obsidian Forge, and Frost Knight armor. Qualifying runs ask for 3-letter arcade initials. Adventure stages hide Ball-Up secret rooms and breakable crates, barrels, and chests that drop coins or roast meat.

## Proportions

- The on-foot camera zooms in on phones (about 2.2x on narrow portrait, 1.5x on desktop and landscape) so the knight stays large and readable.
- Ball-Up shrinks to about half standing height so low tunnels are roll-only.
- Pinball ball diameter is about 4.5% of playfield width.
