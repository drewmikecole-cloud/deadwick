# Working on Lost Hope

Static browser game in `public/`, without a build step. Published by GitHub Pages from `main` through `.github/workflows/deploy.yml`. See README.md for which file holds what.

## Rules
- Use relative paths only. The site lives in a subfolder (`/deadwick/`).
- No outside requests, accounts or services. three.js is in `public/vendor/`.
- Town, guns, gear and sounds are made in code and are original. Bodies, faces, hair and base clothes come from MakeHuman's CC0 assets, baked into `public/models/` by `scripts/bake_humans.py`. Do not add characters, names or logos from other games, shows or films.
- Keep numbers and rules in `rules.js` and the map in `plan.js`, free of drawing, so that they can be tested.
- Best scores must keep loading. Storage keys: `deadwick.best`, `deadwick.muted`.
- Zombies are drawn with one InstancedMesh per body part. Keep it so; a mesh per zombie is too slow on a phone.
- After changing the map, run the rules test: it checks that the dead can reach you and you can reach every shop.
- Run `npm test` before pushing. Look at anything visual at 1280x720 and 844x390 too.
- Keys go through `bindings.js`; write `keyOf(action)` in prompts, never a fixed letter. Storage key: `deadwick.keys`.
- `window.DW` is a small test hook, used by `tests/smoke.mjs`.
