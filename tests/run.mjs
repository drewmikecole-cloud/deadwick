// npm test: every suite in turn. The game rolls dice, so a browser suite that fails gets one more try; failing twice stops the release.
import { spawnSync } from 'node:child_process';
const run = (...args) => { const { status, stdout, stderr } = spawnSync(process.execPath, args, { encoding: 'utf8', timeout: 240000, maxBuffer: 5e7 }); return { ok: status === 0, text: `${stdout}\n${stderr}`.trim() }; };
// GitHub shows the last lines of a failure on the run's page
const tell = (kind, name, text) => { console.log(text.slice(-3000)); if (process.env.GITHUB_ACTIONS) console.log(`::${kind} title=${name}::${text.replace(/%/g, '%25').slice(-1500).replace(/\r?\n/g, '%0A')}`); };
const unit = run('--test', 'tests/rules.test.mjs', 'tests/talk.test.mjs'); if (!unit.ok) { tell('error', 'rules', unit.text); process.exit(1); } console.log('ok rules');
for (const name of ['boot-smoke', 'controls-smoke', 'smoke', 'stealth-smoke', 'expansion-smoke', 'talk-smoke', 'nature-smoke', 'build-smoke', 'rescue-smoke', 'grave-smoke', 'valley-smoke', 'map-smoke', 'car-smoke', 'siege-smoke', 'tribute-smoke', 'storeys-smoke']) {
  let out = run(`tests/${name}.mjs`);
  if (!out.ok) { tell('warning', `${name} failed once`, out.text); out = run(`tests/${name}.mjs`); }
  if (!out.ok) { tell('error', `${name} failed twice`, out.text); process.exit(1); }
  console.log(`ok ${name}`);
}
