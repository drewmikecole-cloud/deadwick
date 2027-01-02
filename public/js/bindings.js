// Which key or mouse button does what, and how to change it. Remembered in this browser.
const KEY = 'deadwick.keys';
/** id: [what the settings call it, its keys]. Extra keys are there from the start and go when you choose your own. */
export const ACTIONS = {
  forward: ['Walk forward', ['KeyW']], back: ['Walk back', ['KeyS']], strafeLeft: ['Step left', ['KeyA']], strafeRight: ['Step right', ['KeyD']],
  run: ['Run', ['ShiftLeft', 'ShiftRight']], jump: ['Jump, brake a car', ['Space']], crouch: ['Crouch', ['KeyZ']],
  fire: ['Attack, shoot, build', ['Mouse0']], aim: ['Aim', ['Mouse2']], reload: ['Reload, turn a piece', ['KeyR']], melee: ['Melee, stealth takedown', ['KeyV']], swap: ['Next weapon, previous page', ['KeyQ']],
  use: ['Interact, next page', ['KeyE', 'KeyF']], retire: ['Loot gear, put down, talk, remove', ['KeyX']], build: ['Building mode', ['KeyB']],
  community: ['Community menu', ['KeyC']], squad: ['Survivors, take control', ['KeyT']], map: ['City map', ['KeyM']], order: ['Call or send a survivor', ['KeyG']], pause: ['Pause', ['KeyP']],
};
/** These always do the same: leaving, confirming, choosing a weapon or building piece, and moving through a menu. */
export const RESERVED = { Escape: 'pause', Enter: 'start', ArrowLeft: 'left', ArrowRight: 'right', Digit1: 'gun1', Digit2: 'gun2', Digit3: 'gun3', Digit4: 'gun4', Digit5: 'gun5', Digit6: 'gun6', Digit7: 'gun7', Digit8: 'gun8', Digit9: 'gun9', Digit0: 'gun10', Minus: 'gun11' };
const REFUSED = new Set([...Object.keys(RESERVED), 'ArrowUp', 'ArrowDown', 'Tab', 'MetaLeft', 'MetaRight', 'ContextMenu', 'F5', 'F11', 'F12', '']);
const WORDS = { Mouse0: 'Left click', Mouse1: 'Middle click', Mouse2: 'Right click', Mouse3: 'Mouse 4', Mouse4: 'Mouse 5', Space: 'Space', ShiftLeft: 'Left Shift', ShiftRight: 'Right Shift', ControlLeft: 'Left Ctrl', ControlRight: 'Right Ctrl', AltLeft: 'Left Alt', AltRight: 'Right Alt', CapsLock: 'Caps Lock', Backquote: '`', Equal: '=', BracketLeft: '[', BracketRight: ']', Backslash: '\\', IntlBackslash: '\\', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/' };
export const keyName = (code) => WORDS[code] ?? code.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'Num ').replace(/([a-z])([A-Z])/g, '$1 $2');
export class Bindings {
  constructor(store = globalThis.localStorage) { this.store = store; this.keys = {}; this.reset(false); this.load(); }
  reset(save = true) { for (const [id, [, keys]] of Object.entries(ACTIONS)) this.keys[id] = [...keys]; this.index(); if (save) this.save(); }
  load() {
    let kept; try { kept = JSON.parse(this.store.getItem(KEY)); } catch { /* none, or no storage */ }
    for (const [id, code] of Object.entries(kept ?? {})) if (ACTIONS[id] && typeof code === 'string' && !REFUSED.has(code)) this.give(id, code);
    this.index();
  }
  /** Only what differs from the usual keys is written down. */
  save() { const own = Object.fromEntries(Object.entries(this.keys).filter(([id, keys]) => keys.join() !== ACTIONS[id][1].join()).map(([id, [code]]) => [id, code])); try { if (Object.keys(own).length) this.store.setItem(KEY, JSON.stringify(own)); else this.store.removeItem(KEY); } catch { /* no storage */ } }
  index() { this.by = new Map(Object.entries(this.keys).flatMap(([id, keys]) => keys.map((code) => [code, id]))); }
  give(id, code) {
    const other = Object.keys(this.keys).find((one) => one !== id && this.keys[one].includes(code)), old = this.keys[id][0];
    if (other) { const left = this.keys[other].filter((one) => one !== code); this.keys[other] = left.length ? left : [old]; } // they trade places, so that nothing is left without a key
    this.keys[id] = [code]; return other ?? null;
  }
  /** Puts an action on a key. Returns { ok, other }: other is the action that had it. */
  set(id, code) { if (!ACTIONS[id] || REFUSED.has(code)) return { ok: false }; const other = this.give(id, code); this.index(); this.save(); return { ok: true, other }; }
  of(code) { return this.by.get(code) ?? null; }
  label(id) { const [first, second] = this.keys[id]; return first === 'ShiftLeft' && second === 'ShiftRight' ? 'Shift' : keyName(first); }
}
