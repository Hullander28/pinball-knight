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

**Pinball (desktop):** A/Left and D/Right (or Shift) flippers, hold Space/Down to charge the plunger, Up/W nudge.

**Mobile:** on-screen pads. Pinball also accepts left/right screen-half taps.

On the title screen, choose an unlocked world with Left/Right, then start. World 1 is Sunlit Castle, World 2 is Lava Forge, and World 3 is Frozen Crypt.

Open **Controls** on the title screen, or the gear button during play, to resize and drag touch pads, swap hands, and rebind keys. Those choices are saved in the browser.

## Proportions

- The on-foot camera is zoomed 30%, so the standing knight reads at about 15% of viewport height.
- Ball-Up shrinks to about half standing height so low tunnels are roll-only.
- Pinball ball diameter is about 4.5% of playfield width.
