# Lost Hope

A first-person zombie survival and community management game for the browser. Bring three randomly generated survivors into an overrun town and build a base that can hold out against the dead.

Play: https://drewmikecole-cloud.github.io/deadwick/

## How to play

Use a keyboard and mouse, a controller, or your thumbs on a phone. The menu shows the controls.

- Hits and kills earn points, and headshots earn more. Spend them at the glowing boards on a shotgun, a rifle, ammo or more health.
- Follow the HUD marker to Crossroads Camp or the Motor Pool. Approach a shelter and interact to claim it after clearing nearby zombies.
- Scavenge supply caches and clear waves to earn supplies. At your base, spend them on an Infirmary, then a Watchtower. Each upgrade adds a bed for a new recruit.
- Open Community with **C**, **View / Select** on a controller, or the on-screen button. Track locations and switch to any living survivor. The squad travels together, and each survivor keeps their own health, trait, weapons, and ammo. You lose the run when the last survivor dies.
- Appoint the active survivor as camp leader for an extra supply on every cleared wave. If the leader dies, appoint a successor from the roster.
- The Factions tab tracks three outposts. Send aid over the radio once per faction per day to earn trust. Living allies deliver supplies daily. Hostile patrols pursue and fire when they see you, and shooting faction members turns their group against you.
- Each in-game day lasts 90 seconds of active play. Zombie bites are fatal after two in-game days, including for survivors you switch away from. The Community menu pauses the clock.
- Runners join from wave 3 and brutes from wave 5.
- Some of the dead drop something useful.
- **Waves Mode** runs the original wave survival game. **Community** opens three browser-local save slots with roaming zombies and more frequent encounters after dark. **Settings** has sound and the controls for your input device.
- Customize or reroll the three founders before the train intro. Save and Exit from the pause menu, or continue an autosave from Community Saves. Retire a healthy teammate from the Camp panel to reuse their name, appearance, and trait in future campaigns.
- Founders and recruits keep their generated appearance. A survivor who turns retains their build, face, clothes, and gear. Your best wave score and sound preference are also stored in your browser.
- Survivors and human faction NPCs share an original, procedurally generated skinned rig. Hoodie, raincoat, and field jacket silhouettes share the same animations. Setup and Legacy portraits render the saved 3D character, including its face and gear.
- Community Mode spans 212 meters across, with 30 separate buildings in the town center and five surrounding districts. Enter through the open doors to salvage items. Use Field Locations to track a building or resource and check for infestations, faction occupation, or previous looting.
- Every community starts with a crafting table at the arrival camp. It moves with your community when you claim a base. Scrap salvaged items at the table to get metal. Collect fallen sticks and craft a hatchet to cut trees for wood. Craft supplies from metal and sticks or wood. Metal also goes into the hatchet and shotgun or rifle ammo.
- In Community Mode, allies and extra claimed locations deliver broken hardware and an appointed leader gathers sticks at a claimed base. The roadside salvage and stick piles refresh each day.
- Claim a cleared building at its entrance. Upgrade your base to raise the claim limit from one to three, then six. Larger sites require more survivors and more strength. Strength comes from living survivors, base upgrades, a leader, and survivors carrying long guns. Factions can occupy unclaimed buildings. Allied factions will hand over a site when you qualify to claim it.

## Working on it

There is no build step; `public/` is the whole site.

    npm install
    npm run dev     # then open http://localhost:8010
    npm test        # the rules, then a short game in Chromium

| File in `public/js/` | What it holds |
|---|---|
| `rules.js` | Combat, pathfinding, survivor traits and base progression |
| `plan.js` | The town, shops, shelters, supply caches and zombie spawn points |
| `kit.js`, `town.js` | Shapes and materials, and the town built from them |
| `zombies.js`, `arms.js` | The dead, and the guns in your hands |
| `sound.js`, `input.js` | Sounds, and keyboard, mouse, controller and touch |
| `main.js` | The game itself |
| `community.js` | Community panel and in-world site markers |

Every push to `main` is tested and then published by GitHub Pages.

Drawn with [three.js](https://threejs.org), under the licence in `public/vendor/`.
