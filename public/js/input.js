// Mouse and keyboard, a controller, or fingers on a phone: all end up as the same few wishes.
const $ = (id) => document.getElementById(id);
import { Bindings, RESERVED } from './bindings.js';
export class Input {
  constructor(canvas) {
    this.canvas = canvas; this.keys = new Set(); this.look = { x: 0, y: 0 }; this.pressed = new Set(); this.mode = matchMedia('(pointer: coarse)').matches ? 'touch' : 'mouse'; this.fire = this.aim = this.touchFire = this.padFire = this.padAim = false; this.stick = { x: 0, y: 0 }; this.pad = { x: 0, y: 0 }; this.old = []; this.on = false; this.speed = 1; this.bindings = new Bindings();
    addEventListener('keydown', (e) => { if (e.target instanceof HTMLInputElement && e.code !== 'Escape') return; if (e.repeat || (!this.on && e.target instanceof HTMLButtonElement && ['Enter', 'Space'].includes(e.code))) return; this.mode = 'mouse'; this.press(e.code); if (this.on && (['Space', 'Tab', 'ArrowUp', 'ArrowDown'].includes(e.code) || this.bindings.of(e.code) && !e.ctrlKey && !e.metaKey)) e.preventDefault(); });
    addEventListener('keyup', (e) => this.lift(e.code)); addEventListener('blur', () => this.release());
    canvas.addEventListener('mousedown', (e) => { if (!this.on) return; this.mode = 'mouse'; if (document.pointerLockElement !== canvas) this.lock(); this.press('Mouse' + e.button); if (e.button) e.preventDefault(); });
    addEventListener('mouseup', (e) => { this.lift('Mouse' + e.button); if (this.on && e.button > 2) e.preventDefault(); }); canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('mousemove', (e) => { if (this.on && this.mode === 'mouse' && (document.pointerLockElement === canvas || e.buttons)) { this.look.x += Math.max(-150, Math.min(150, e.movementX)) * .0021; this.look.y += Math.max(-150, Math.min(150, e.movementY)) * .0021; } });
    canvas.addEventListener('wheel', (e) => { if (this.on) { this.pressed.add('swap'); e.preventDefault(); } }, { passive: false });
    this.touches();
  }
  /** A key or mouse button goes down: it is held, and it may mean something by itself. */
  press(code) { this.keys.add(code); const a = this.bindings.of(code) ?? RESERVED[code]; if (a === 'fire') { if (this.on) this.fire = true; } else if (a === 'aim') { if (this.on) this.aim = true; } else if (a) this.pressed.add(a); }
  lift(code) { this.keys.delete(code); const a = this.bindings.of(code); if (a === 'fire') this.fire = false; if (a === 'aim') this.aim = false; }
  holds(id) { return this.bindings.keys[id].some((code) => this.keys.has(code)); }
  lock() { try { this.canvas.requestPointerLock?.()?.catch?.(() => {}); } catch { /* not allowed here: dragging looks round */ } }
  release() { this.keys.clear(); this.fire = this.aim = this.touchFire = false; this.stick.x = this.stick.y = 0; }
  touches() {
    const area = $('touch'), base = $('stick'), nub = $('nub'); let move = null, look = null; const start = (e) => { this.mode = 'touch'; };
    addEventListener('touchstart', start, { passive: true });
    area.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') return; e.preventDefault(); this.mode = 'touch'; const b = e.target.closest('[data-do]'), a = b?.dataset.do;
      if (a === 'fire') { this.touchFire = true; look = { id: e.pointerId, x: e.clientX, y: e.clientY, fire: true }; } else if (a === 'aim') this.aim = !this.aim; else if (a) this.pressed.add(a);
      else if (e.clientX < innerWidth * .45 && !move) { move = { id: e.pointerId, x: e.clientX, y: e.clientY }; base.style.left = e.clientX + 'px'; base.style.top = e.clientY + 'px'; base.classList.add('on'); } else if (!look) look = { id: e.pointerId, x: e.clientX, y: e.clientY }; if (b) b.classList.add('on'); try { area.setPointerCapture(e.pointerId); } catch { /* gone already */ } });
    area.addEventListener('pointermove', (e) => { if (move?.id === e.pointerId) { const dx = e.clientX - move.x, dy = e.clientY - move.y, d = Math.hypot(dx, dy), k = Math.min(1, d / 52) / (d || 1); this.stick.x = dx * k; this.stick.y = dy * k; nub.style.transform = `translate(${this.stick.x * 40}px,${this.stick.y * 40}px)`; } else if (look?.id === e.pointerId) { this.look.x += (e.clientX - look.x) * .0062; this.look.y += (e.clientY - look.y) * .005; look.x = e.clientX; look.y = e.clientY; } });
    const end = (e) => { if (move?.id === e.pointerId) { move = null; this.stick.x = this.stick.y = 0; nub.style.transform = ''; base.classList.remove('on'); } if (look?.id === e.pointerId) { if (look.fire) this.touchFire = false; look = null; } for (const b of area.querySelectorAll('.on')) if (b !== base) b.classList.remove('on'); }; area.addEventListener('pointerup', end); area.addEventListener('pointercancel', end);
  }
  gamepad(dt) {
    const p = [...(navigator.getGamepads?.() || [])].find((g) => g?.connected && g.mapping === 'standard') || null; this.pad.x = this.pad.y = 0; this.padFire = this.padAim = false; if (!p) return; const dead = (v) => Math.abs(v) < .16 ? 0 : (v - Math.sign(v) * .16) / .84, [lx, ly, rx, ry] = p.axes.map(dead), b = p.buttons.map((x) => x.pressed || x.value > .4);
    if (lx || ly || rx || ry || b.some(Boolean)) this.mode = 'pad'; if (this.mode === 'pad') { this.pad.x = lx; this.pad.y = ly; const k = (b[6] ? 1.4 : 2.9) * dt; this.look.x += rx * Math.abs(rx) ** .5 * k; this.look.y += ry * Math.abs(ry) ** .5 * k * .75; this.padFire = b[7]; this.padAim = b[6]; }
    for (const [i, a] of [[0, 'jump'], [0, 'start'], [0, 'activate'], [2, 'reload'], [3, 'swap'], [1, 'use'], [5, 'swap'], [4, 'melee'], [11, 'crouch'], [8, 'community'], [9, 'pause'], [9, 'start'], [12, 'previous'], [13, 'following'], [14, 'squad'], [15, 'right'], [5, 'nexttab'], [4, 'prevtab']]) if (b[i] && !this.old[i]) this.pressed.add(a); this.run = b[10]; this.old = b;
  }
  /** What you want this moment. Looks and presses are handed out once. */
  read(dt) {
    this.gamepad(dt); const k = (id, arrow) => this.holds(id) || this.keys.has(arrow) ? 1 : 0; let x = k('strafeRight', 'ArrowRight') - k('strafeLeft', 'ArrowLeft') + this.stick.x + this.pad.x, y = k('back', 'ArrowDown') - k('forward', 'ArrowUp') + this.stick.y + this.pad.y; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    const w = { x, y, look: { ...this.look }, fire: this.fire || this.touchFire || this.padFire, aim: this.aim || this.padAim, run: this.holds('run') || !!this.run && this.mode === 'pad' || this.mode === 'touch' && this.stick.y < -.93, did: this.pressed }; this.pressed = new Set(); this.look.x = this.look.y = 0; return w;
  }
}
