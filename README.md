# Deadwick

A 3D zombie survival game for the browser. Night has fallen on the small town of Deadwick, and the dead come in waves. See how many you can last.

Play: https://drewmikecole-cloud.github.io/deadwick/

## How to play

Use a keyboard and mouse, a controller, or your thumbs on a phone. The menu shows the controls.

- Hits and kills earn points, and headshots earn more. Spend them at the glowing boards on a shotgun, a rifle, ammo or more health.
- Runners join from wave 3 and brutes from wave 5.
- Some of the dead drop something useful.
- Your best score is kept in your own browser. The game has no accounts and sends nothing anywhere.

## Working on it

There is no build step; `public/` is the whole site.

    npm install
    npm run dev     # then open http://localhost:8010
    npm test        # the rules, then a short game in Chromium

| File in `public/js/` | What it holds |
|---|---|
| `rules.js` | Guns, kinds of zombie, waves, collisions, bullets and path finding. No drawing. |
| `plan.js` | The map: houses, shops, and where the dead rise |
| `kit.js`, `town.js` | Shapes and materials, and the town built from them |
| `zombies.js`, `arms.js` | The dead, and the guns in your hands |
| `sound.js`, `input.js` | Sounds, and keyboard, mouse, controller and touch |
| `main.js` | The game itself |

Every push to `main` is tested and then published by GitHub Pages.

Drawn with [three.js](https://threejs.org), under the licence in `public/vendor/`.
